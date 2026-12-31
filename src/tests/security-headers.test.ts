// 驗證 Worker 回應的安全標頭與 CSP。
import { describe, expect, it } from 'vite-plus/test'
import app from '../index'
import type { AppBindings } from '../server/api/types'

function directiveSources(policy: string, directive: string): string[] {
  const value = policy
    .split(';')
    .map(part => part.trim())
    .find(part => part.startsWith(`${directive} `))

  return value?.split(/\s+/).slice(1) ?? []
}

function styleNonce(policy: string): string | undefined {
  const source = directiveSources(policy, 'style-src').find(value => value.startsWith("'nonce-") && value.endsWith("'"))
  return source?.slice(7, -1)
}

describe('安全標頭', () => {
  it('CSP 允許 GA、Cloudflare Analytics 與 JaaS 實際使用的瀏覽器端來源（Firebase 已移除 #81）', async () => {
    const response = await app.request('/api/hello')
    const policy = response.headers.get('Content-Security-Policy')

    expect(policy).not.toBeNull()
    const scriptSources = directiveSources(policy!, 'script-src')
    const styleSources = directiveSources(policy!, 'style-src')
    const connectSources = directiveSources(policy!, 'connect-src')
    const frameSources = directiveSources(policy!, 'frame-src')

    expect(scriptSources).toContain('https://www.googletagmanager.com')
    expect(scriptSources).toContain('https://static.cloudflareinsights.com')
    expect(scriptSources).not.toContain('https://apis.google.com')
    expect(scriptSources).not.toContain('https://*.firebaseio.com')
    expect(scriptSources).toContain('https://8x8.vc')
    expect(scriptSources).toContain("'sha256-3bzWVxQE32IZQKH9eh8KzyHuhXOlMrboDVVBRd0fWTU='")
    expect(scriptSources).not.toContain("'unsafe-inline'")
    expect(styleSources).not.toContain("'unsafe-inline'")
    expect(styleNonce(policy!)).toBeTruthy()
    expect(connectSources).toContain("'self'")
    expect(connectSources).toContain('https://*.google-analytics.com')
    expect(connectSources).not.toContain('https://*.firebaseio.com')
    expect(connectSources).not.toContain('wss://*.firebaseio.com')
    expect(connectSources).toContain('https://8x8.vc')
    expect(connectSources).toContain('wss://8x8.vc')
    expect(connectSources).toContain('https://api.realtime.cloudflare.com')
    expect(connectSources).toContain('wss://api.realtime.cloudflare.com')
    expect(frameSources).not.toContain('https://*.firebaseapp.com')
    expect(frameSources).toContain('https://8x8.vc')
  })

  it('每次 SSR 請求以不同 nonce 放行 Vite 注入的樣式', async () => {
    const firstResponse = await app.request('/')
    const secondResponse = await app.request('/')
    const firstPolicy = firstResponse.headers.get('Content-Security-Policy')
    const secondPolicy = secondResponse.headers.get('Content-Security-Policy')

    expect(firstPolicy).not.toBeNull()
    expect(secondPolicy).not.toBeNull()

    const firstNonce = styleNonce(firstPolicy!)
    const secondNonce = styleNonce(secondPolicy!)
    const firstHtml = await firstResponse.text()
    const secondHtml = await secondResponse.text()

    expect(firstNonce).toBeTruthy()
    expect(secondNonce).toBeTruthy()
    expect(firstNonce).not.toBe(secondNonce)
    expect(firstHtml).toContain(`<meta property="csp-nonce" nonce="${firstNonce}" />`)
    expect(secondHtml).toContain(`<meta property="csp-nonce" nonce="${secondNonce}" />`)
  })

  it('會議頁放行 UI Kit 固定啟動樣式、舉手定位與 blob 圖片，不放行任意行內樣式或 blob 腳本', async () => {
    const response = await app.request('/online-meeting')
    const policy = response.headers.get('Content-Security-Policy') ?? ''

    expect(directiveSources(policy, 'style-src')).toContain("'sha256-5dj5qCRirgT8h5iama8A2uTEz/uMJJ+Buxg3CYYNQAw='")
    expect(directiveSources(policy, 'style-src')).not.toContain("'unsafe-inline'")
    expect(directiveSources(policy, 'style-src-attr')).toEqual(["'unsafe-hashes'", "'sha256-iediXahgqjSunDAyx/O6o8kZutpGagQsRQeWU89hwiM='"])
    expect(directiveSources(policy, 'img-src')).toContain('blob:')
    expect(directiveSources(policy, 'script-src')).not.toContain('blob:')
  })

  it('議題頁 CSP 僅放行 SlideShare 的簡報嵌入路徑（#174）', async () => {
    const response = await app.request('/topic/2026_AI_C_Protection')
    const policy = response.headers.get('Content-Security-Policy') ?? ''

    expect(directiveSources(policy, 'frame-src').filter(source => source.includes('slideshare.net'))).toEqual(['https://www.slideshare.net/slideshow/embed_code/key/'])
  })

  it('只放行 Civic Talk 公開嵌入路徑，包含從首頁經 SPA 導覽進入', async () => {
    for (const path of ['/', '/topic/civic-1']) {
      const response = await app.request(path)
      const sources = directiveSources(response.headers.get('Content-Security-Policy') ?? '', 'frame-src')
      expect(sources.filter(source => source.includes('civic.vtaiwan.tw'))).toEqual(['https://civic.vtaiwan.tw/embed/issues/'])
    }
  })

  it('ASSETS 回傳 immutable headers 時仍可附加安全標頭', async () => {
    const location = 'https://cdn.example/styles.css'
    const bindings = {
      ASSETS: {
        fetch: async () => Response.redirect(location),
      },
    } as unknown as AppBindings

    const response = await app.request('https://www.vtaiwan.tw/styles.css', {}, bindings)

    expect(response.status).toBe(302)
    expect(response.headers.get('location')).toBe(location)
    expect(response.headers.get('Content-Security-Policy')).not.toBeNull()
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff')
  })

  it('WebSocket 握手失敗的 HTTP 回應仍附加安全標頭', async () => {
    const response = await app.request('https://www.vtaiwan.tw/api/meeting/ws/20260803', {
      headers: { upgrade: 'websocket', origin: 'https://www.vtaiwan.tw' },
    })

    expect(response.status).toBe(500)
    expect(response.headers.get('Content-Security-Policy')).not.toBeNull()
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff')
  })
})
