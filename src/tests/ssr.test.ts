// 驗證各路由的 HTTP 狀態、頁首標題與 SSR 首屏。
import { describe, it, expect } from 'vite-plus/test'
import type { RouteRecordRaw } from 'vue-router'
import { routes } from '#routes-runtime'
import app from '../index'
import { renderPage } from '../ssr/render'
import { titleForTopicDetail } from '../ssr/heads'
import zhTW from '../l10n/zh-TW.json'

// SSR 煙霧測試：對路由表每條 route 實際跑 renderPage()，取代「vp run dev 目視」的 SSR 首屏那一半。
// 涵蓋：renderToString 不丟例外（含誤觸瀏覽器 API 的 SSR 安全違規）、HTTP status 符合
// meta.status、<title> 有內容、首屏非空殼。hydration mismatch 仍需真瀏覽器，不在此測。

const origin = 'https://www.vtaiwan.tw'
const cspNonce = 'ssr-test-nonce'

// 動態 segment 的測試填值：新增帶參數的 route 時在此補一筆，缺漏會直接讓測試失敗提醒。
const paramSamples: Record<string, string> = {
  w: 'vtaiwan',
  id: 'sample-topic',
  slug: 'sample-newsletter',
  meeting_id: '20250621',
}

function samplePath(route: RouteRecordRaw): string {
  // catch-all route（/:pathMatch(.*)*）：用一條必然不存在的路徑測 404 殼
  if (route.path.startsWith('/:')) return '/this-page-does-not-exist'
  return route.path.replace(/:([A-Za-z_]+)/g, (_match, name: string) => {
    const value = paramSamples[name]
    if (!value) {
      throw new Error(`route "${route.path}" 的動態參數 ":${name}" 缺少測試填值，請補進 paramSamples`)
    }
    return value
  })
}

describe('SSR 煙霧測試', () => {
  for (const route of routes) {
    const path = samplePath(route)
    const expectedStatus = typeof route.meta?.['status'] === 'number' ? route.meta['status'] : 200

    it(`${String(route.name)}: renderPage("${path}") 回 ${expectedStatus} 且首屏完整`, async () => {
      const { html, status } = await renderPage(path, origin, cspNonce)

      expect(status).toBe(expectedStatus)
      // head 完整：title 非空
      expect(html).toMatch(/<title>[^<]*\S[^<]*<\/title>/)
      // 首屏非空殼：SSR 必須輸出實際內容，而非留給 client 全量渲染
      expect(html).toContain('<div id="app">')
      expect(html).not.toContain('<div id="app"></div>')
    })
  }

  it('舊會議網址直接請求時永久重導，並保留查詢參數', async () => {
    const response = await app.request(`${origin}/jitsi/?source=bookmark`)

    expect(response.status).toBe(308)
    expect(response.headers.get('location')).toBe('/online-meeting?source=bookmark')
  })

  it('導覽列保留聚會頁連結，聚會頁入口連到正式 RealtimeKit 會議', async () => {
    const response = await app.request(`${origin}/meetups`)
    const html = await response.text()
    expect(html.match(/<nav\b[^>]*>[\s\S]*?<\/nav>/)?.[0]).toContain('href="/meetups"')
    expect(html.split('</nav>')[1]).toMatch(/<a\b[^>]*href="\/online-meeting"[^>]*>[^<]*<br/)
    expect(html).not.toContain('href="/temp-meeting"')
  })

  it('/online-meeting 回傳 RealtimeKit 沉浸式會議首屏與對應分享網址', async () => {
    const response = await app.request(`${origin}/online-meeting`)
    const html = await response.text()

    expect(response.status).toBe(200)
    expect(html).not.toContain('<footer')
    expect(html).toContain(`<meta property="og:url" content="${origin}/online-meeting" />`)
    expect(html).toContain(zhTW.jitsi.loginHint)
    expect(html).not.toContain(`placeholder="${zhTW.jitsi.namePlaceholder}"`)
  })

  it('/online-meeting 首屏不依賴 CSP 會封鎖的 style 屬性隱藏會議容器', async () => {
    const { html } = await renderPage('/online-meeting', origin, cspNonce)

    expect(html).toMatch(/<div\b[^>]*class="(?=[^"]*\bhidden\b)(?=[^"]*\bh-full\b)(?=[^"]*\bw-full\b)[^"]*"[^>]*><\/div>/)
    expect(html).not.toContain('style="display:none;"')
  })

  it('單一議題在動態資料載入前以 routeName 產生 title 與 og:title', async () => {
    const { html } = await renderPage('/topic/2026_AI_C_Protection', origin, cspNonce)

    expect(html).toContain('<title>2026_AI_C_Protection - vTaiwan</title>')
    expect(html).toContain('<meta property="og:title" content="2026_AI_C_Protection - vTaiwan" />')
  })

  it('單一議題取得動態資料後以實際名稱產生瀏覽器 title', () => {
    const title = titleForTopicDetail('2026_AI_C_Protection', key => key, '2026審議大會：AI時代的風險評估')

    expect(title).toBe('2026審議大會：AI時代的風險評估 - vTaiwan')
  })
})
