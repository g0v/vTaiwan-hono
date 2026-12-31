// 掛載 Worker API、安全中介層、靜態資產與 SSR 請求入口。
import { Hono } from 'hono'
import { csrf } from 'hono/csrf'
import { NONCE, secureHeaders } from 'hono/secure-headers'
import admin from './server/api/admin'
import hello from './server/api/hello'
import jitsiToken from './server/api/jitsi_token'
import realtimekitToken from './server/api/realtimekit'
import mastodon from './server/api/mastodon'
import proxy from './server/api/proxy'
import transcription from './server/api/transcription'
import type { AppEnv } from './server/api/types'
import auth from './server/api/auth'
import meeting from './server/api/meeting'
export { MeetingRoom } from './durable-objects/meeting-room'
import { isActiveAdminRole, tryGetAuthContext } from './server/lib/authorization'
import { renderPage } from './ssr/render'
import { SLIDESHARE_EMBED_SOURCE } from './lib/topic-introduction'
import { CIVIC_TALK_EMBED_SOURCE } from './lib/current-topics'

// /admin（含子路徑）需管理員以上；此為真正的授權邊界（robots.txt 只是 crawler 提示）。
// 前端 NavBar/AdminView 的顯示守衛只是 UX，直接打 /admin 一律在 Worker 端把關。
function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/')
}

// session 讀取失敗（例如綁定缺失）時保守視為未授權。
// 此處只看角色、不看 session 新鮮度：管理員但 session 已不新鮮時仍回 200，
// 讓 /admin 能顯示二次驗證畫面（回 403 會連重新登入的入口都看不到）。
// 後台真正的資料與寫入端點（/api/auth/admin/*、逐字稿寫入）另有新鮮度把關，見 step-up.ts。
async function isAdminRequest(env: AppEnv['Bindings'], headers: Headers): Promise<boolean> {
  const context = await tryGetAuthContext(env, headers)
  return context !== null && isActiveAdminRole(context.role, context.banned)
}

const app = new Hono<AppEnv>()

const securityHeaders = secureHeaders({
  contentSecurityPolicy: {
    defaultSrc: ["'self'"],
    baseUri: ["'self'"],
    objectSrc: ["'none'"],
    scriptSrc: ["'self'", "'sha256-3bzWVxQE32IZQKH9eh8KzyHuhXOlMrboDVVBRd0fWTU='", 'https://www.googletagmanager.com', 'https://static.cloudflareinsights.com', 'https://8x8.vc', 'https://pol.is'],
    // 官方 HandRaise addon 使用兩段固定樣式與行內定位；UI Kit 啟動 CSS 則在 setNonce 前注入。
    // 站內路由切換不會重新請求文件，因此在共用 CSP 精確放行這些固定樣式。
    styleSrc: [
      "'self'",
      NONCE,
      'https://fonts.googleapis.com',
      "'sha256-D2xEAB1IlT+lMZCe8rmBzf77bu1UqtZUnwMvHm7hwnI='",
      "'sha256-Z0cTzpgj7kZxb4ymAgAPkyCYCZQRjSsJxu7EUKODHeg='",
      "'sha256-5dj5qCRirgT8h5iama8A2uTEz/uMJJ+Buxg3CYYNQAw='",
    ],
    styleSrcAttr: ["'unsafe-hashes'", "'sha256-iediXahgqjSunDAyx/O6o8kZutpGagQsRQeWU89hwiM='"],
    fontSrc: ["'self'", 'https://fonts.gstatic.com'],
    // RealtimeKit 會以 blob URL 載入本機生成的 SVG 圖片。
    imgSrc: ["'self'", 'https:', 'blob:'],
    connectSrc: [
      "'self'",
      'https://www.googletagmanager.com',
      'https://*.google-analytics.com',
      'https://*.analytics.google.com',
      'https://8x8.vc',
      'wss://8x8.vc',
      'https://api.realtime.cloudflare.com',
      'wss://api.realtime.cloudflare.com',
      'https://rtk-assets.realtime.cloudflare.com',
      'https://r2.cloudflarestorage.com',
    ],
    mediaSrc: ["'self'", 'blob:', 'https://rtk-assets.realtime.cloudflare.com'],
    workerSrc: ["'self'", 'blob:'],
    frameSrc: [
      'https://accounts.google.com',
      'https://pol.is',
      'https://app.sli.do',
      'https://livehouse.in',
      'https://embed.livehouse.in',
      'https://form.typeform.com',
      'https://docs.google.com',
      SLIDESHARE_EMBED_SOURCE,
      CIVIC_TALK_EMBED_SOURCE,
      'https://calendar.google.com',
      'https://8x8.vc',
    ],
    frameAncestors: ["'self'"],
    formAction: ["'self'"],
  },
  referrerPolicy: 'strict-origin-when-cross-origin',
  xContentTypeOptions: true,
  xFrameOptions: 'SAMEORIGIN',
  // 不啟用 middleware 的其他預設標頭，維持目前跨來源與登入流程行為。
  crossOriginResourcePolicy: false,
  crossOriginOpenerPolicy: false,
  originAgentCluster: false,
  strictTransportSecurity: true,
  xDnsPrefetchControl: false,
  xDownloadOptions: false,
  xPermittedCrossDomainPolicies: false,
  xXssProtection: true,
  removePoweredBy: true,
})

app.use('*', async (c, next) => {
  // WebSocket Upgrade（101）不加安全標頭：101 回應只需升級相關標頭，
  // 且 Cloudflare 的升級回應不可複製或修改 headers。
  if (c.req.header('Upgrade')?.toLowerCase() === 'websocket') {
    await next()
    if (c.res.status === 101) return

    // 握手失敗的 4xx/5xx 仍是一般 HTTP 回應，保留安全標頭。
    c.res = new Response(c.res.body, c.res)
    await securityHeaders(c, async () => {})
    return
  }

  await securityHeaders(c, async () => {
    await next()
    // ASSETS.fetch() 等 Fetch API 回應的 headers guard 可能是 immutable；先建立
    // 可修改的副本，讓 secureHeaders 能在 downstream 完成後安全地附加標頭。
    c.res = new Response(c.res.body, c.res)
  })
})

// ⚠️ 全域 /api/* 中介層一律寫在下面的 app.route() 區塊之前。
// Hono 依註冊順序組出 handler chain，而子 app 的 handler 一旦回應就結束整條 chain——
// 寫在 app.route() 之後的 /api/* 中介層對所有掛載的子 app 都會靜默失效（不會有任何錯誤）。
// 這是本站授權模型的第一道閘，api-routing.test.ts 釘住這個順序。
app.use('/api/*', csrf())

// 純 JSON / 文字 API：直接回傳，不走 SSR
app.route('/api/auth', auth)
app.route('/api/hello', hello)
app.route('/api/proxy', proxy)
app.route('/api/mastodon', mastodon)
app.route('/api/jitsi-token', jitsiToken)
app.route('/api/realtimekit-token', realtimekitToken)
app.route('/api/transcription', transcription)
app.route('/api/admin', admin)
app.route('/api/meeting', meeting)

// 其他 GET 請求：靜態檔交給 ASSETS，其餘交給 Vue SSR + vue-router。
app.get('*', async c => {
  const url = new URL(c.req.url)
  // 舊會議網址先回 HTTP 重導；站內導覽則由共用 Vue 路由表處理。
  if (/^\/jitsi\/?$/i.test(url.pathname)) {
    return new Response(null, { status: 308, headers: { Location: `/online-meeting${url.search}` } })
  }

  // 如果是靜態檔案請求（有副檔名，如 .css, .js, .svg, .png, .ico），則交給 ASSETS 處理
  const hasExtension = /\.[a-zA-Z0-9]+$/.test(url.pathname)
  if (hasExtension) {
    if (!c.env.ASSETS) return c.notFound()
    return c.env.ASSETS.fetch(c.req.raw)
  }

  const rendered = await renderPage(`${url.pathname}${url.search}${url.hash}`, url.origin, c.get('secureHeadersNonce'))

  // /admin 路由守衛：非管理員一律回 403（HTML 殼不變，僅覆寫狀態碼，避免 hydration mismatch；
  // 前端 AdminView 於 client 端顯示 403／二次驗證畫面）。
  if (isAdminPath(url.pathname) && !(await isAdminRequest(c.env, c.req.raw.headers))) {
    return c.html(rendered.html, 403)
  }

  return c.html(rendered.html, rendered.status)
})

export default app
