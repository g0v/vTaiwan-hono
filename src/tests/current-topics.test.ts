// 驗證當前議題索引、官方嵌入限制與歷史索引隔離。
import { readFile } from 'node:fs/promises'
import { describe, expect, it, vi } from 'vite-plus/test'
import app from '../index'
import { getCurrentTopics, isCurrentTopicRoute, parseCurrentTopics } from '../lib/current-topics'
import { getTopicSummaries } from '../lib/topic-history'

const sample = {
  title: '測試議題',
  description: '公開簡介',
  status: '意見徵集',
  cover: '/images/cover.png',
  embedUrl: 'https://civic.vtaiwan.tw/embed/issues/1?view=briefing&theme=light',
}

describe('當前議題', () => {
  it('保留編排順序與資料，依 Civic Talk ID 產生獨立路由並去重', () => {
    const topics = parseCurrentTopics([sample, { ...sample, title: '重複' }, { ...sample, embedUrl: 'https://civic.vtaiwan.tw/embed/issues/2?view=opinions' }])
    expect(topics).toEqual([
      { ...sample, routeName: 'civic-1', fullUrl: 'https://civic.vtaiwan.tw/issues/1' },
      { ...sample, embedUrl: 'https://civic.vtaiwan.tw/embed/issues/2?view=opinions', routeName: 'civic-2', fullUrl: 'https://civic.vtaiwan.tw/issues/2' },
    ])
    expect(isCurrentTopicRoute('civic-1')).toBe(true)
    expect(isCurrentTopicRoute('2026_AI_C_Protection')).toBe(false)
    expect(isCurrentTopicRoute('civic-01')).toBe(false)
  })

  it.each([
    'http://civic.vtaiwan.tw/embed/issues/1',
    'https://civic.vtaiwan.tw.evil.example/embed/issues/1',
    'https://user:pass@civic.vtaiwan.tw/embed/issues/1',
    'https://civic.vtaiwan.tw/issues/1',
    'https://civic.vtaiwan.tw/embed/issues/01',
    'https://civic.vtaiwan.tw/embed/issues/9007199254740992',
    'https://civic.vtaiwan.tw/embed/issues/1?view=briefing&view=opinions',
    'https://civic.vtaiwan.tw/embed/issues/1?redirect=https://example.com',
    'https://civic.vtaiwan.tw/embed/issues/1?theme=unknown',
    'https://civic.vtaiwan.tw/embed/issues/1#test',
    'javascript:alert(1)',
  ])('拒絕非官方或不合規的嵌入 %s', embedUrl => {
    expect(parseCurrentTopics([{ ...sample, embedUrl }])).toEqual([])
  })

  it('無效項目不影響有效項目，封面不接受非 HTTPS 或跨站相對位置', () => {
    expect(parseCurrentTopics([null, { ...sample, status: '歷史案件' }, { ...sample, title: ' ' }, { ...sample, cover: '//example.com/a.png' }])).toEqual([
      { ...sample, cover: '', routeName: 'civic-1', fullUrl: 'https://civic.vtaiwan.tw/issues/1' },
    ])
    expect(parseCurrentTopics([{ ...sample, cover: 'javascript:alert(1)' }])[0]?.cover).toBe('')
    expect(parseCurrentTopics([{ ...sample, cover: '/a/..//example.com/image.png' }])[0]?.cover).toBe('')
    expect(() => parseCurrentTopics({})).toThrow('Invalid current topics index')
  })

  it('使用獨立站內資產；當前來源失敗不阻止歷史索引，並可重試', async () => {
    let fail = true
    const assets = {
      async fetch(request: Request) {
        const { pathname } = new URL(request.url)
        if (pathname === '/current-topics.json') return fail ? new Response(null, { status: 503 }) : Response.json([sample])
        if (pathname === '/history/topics.json') return new Response(await readFile(new URL('../../public/history/topics.json', import.meta.url), 'utf8'))
        return new Response(null, { status: 404 })
      },
    }
    const fetchAsset = vi.fn((path: string) => app.request(path, undefined, { ASSETS: assets }))
    vi.stubGlobal('fetch', fetchAsset)
    try {
      const [history, current] = await Promise.allSettled([getTopicSummaries(), getCurrentTopics()])
      expect(history.status).toBe('fulfilled')
      if (history.status === 'fulfilled') expect(history.value).toContainEqual(expect.objectContaining({ routeName: '2026_AI_C_Protection' }))
      expect(current.status).toBe('rejected')
      fail = false
      const [a, b] = await Promise.all([getCurrentTopics(), getCurrentTopics()])
      expect(a).toEqual(b)
      expect(a[0]?.routeName).toBe('civic-1')
      expect(fetchAsset).toHaveBeenCalledTimes(3)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('正式索引無無效重複列，且路由命名空間不與歷史快照衝突', async () => {
    const current = JSON.parse(await readFile(new URL('../../public/current-topics.json', import.meta.url), 'utf8'))
    expect(Array.isArray(current)).toBe(true)
    expect(parseCurrentTopics(current)).toHaveLength(current.length)
    const history = JSON.parse(await readFile(new URL('../../public/history/topics.json', import.meta.url), 'utf8')) as { routeName: string | null }[]
    expect(history.some(topic => topic.routeName !== null && isCurrentTopicRoute(topic.routeName))).toBe(false)
  })
})
