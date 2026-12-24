// 驗證瀏覽器透過本站資產入口讀取歷史議題，以及舊代理已退役。
import { readFile } from 'node:fs/promises'
import { describe, expect, it, vi } from 'vite-plus/test'
import app from '../index'
import { getTopicDetail, getTopicSummaries } from '../lib/topic-history'

describe('歷史議題快照', () => {
  it('從站內資產讀取已標為歷史案件的索引，且每筆詳情都可讀取', async () => {
    const assets = {
      async fetch(request: Request) {
        const { pathname } = new URL(request.url)
        const json = await readFile(new URL(`../../public${pathname}`, import.meta.url), 'utf8')
        return new Response(json, { headers: { 'Content-Type': 'application/json' } })
      },
    }
    const fetchAsset = vi.fn((path: string) => {
      if (!path.startsWith('/history/')) throw new Error(`Unexpected archive request: ${path}`)
      return app.request(path, undefined, { ASSETS: assets })
    })
    vi.stubGlobal('fetch', fetchAsset)

    try {
      const [topics, sameTopics] = await Promise.all([getTopicSummaries(), getTopicSummaries()])
      expect(sameTopics).toEqual(topics)
      expect(fetchAsset).toHaveBeenCalledTimes(1)
      expect(topics).toContainEqual(expect.objectContaining({ id: 2161, routeName: '2026_AI_C_Protection' }))
      expect(new Set(topics.map(topic => topic.status))).toEqual(new Set(['歷史案件']))
      const details = await Promise.all(topics.map(topic => getTopicDetail(topic.id)))
      expect(details.map(detail => detail.id)).toEqual(topics.map(topic => topic.id))
      expect(details.map(detail => detail.posts.length)).toEqual(topics.map(topic => topic.posts_count))
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it.each(['/api/discourse/topics?detailed=1', '/api/discourse/topics?category=/c/meta-data.json', '/api/discourse/topic/2161'])('不再提供 %s 代理', async path => {
    const response = await app.request(path)

    expect(response.status).toBe(404)
  })
})
