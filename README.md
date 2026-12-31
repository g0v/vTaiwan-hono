# vTaiwan-hono

> 🤖 用 AI coding agent 開發本專案？請先看 [`AGENTS.md`](./AGENTS.md)（SSR 架構、程式碼慣例、i18n 規則、驗證與 commit 規範）。

視覺設計來自：https://github.com/Tofuswang/vtaiwan-design-system

**EN:** SSR re-implementation of the vTaiwan website. It **parallel-migrates the pages and features of the existing [`vue.vTaiwan-neo`](https://github.com/g0v/vue.vTaiwan-neo) site** onto a **Hono + Vue 3 SSR + Cloudflare Workers** stack, applying the new **[vtaiwan-design-system](https://github.com/Tofuswang/vtaiwan-design-system)** visual language. Hono handles API / entry routing; the site UI is server-rendered per request and hydrated client-side with vue-router. Multilingual (zh-TW / en / ja / de / fr) via vue-i18n.

**中文：**vTaiwan 官網的 SSR 版本。以 **Hono + Vue 3 SSR + Cloudflare Workers** 技術棧，**平行搬移現有 [`vue.vTaiwan-neo`](https://github.com/g0v/vue.vTaiwan-neo) 官網的頁面與功能**，並套用 [vtaiwan-design-system](https://github.com/Tofuswang/vtaiwan-design-system) 的新視覺設計。API／入口路由用 Hono；畫面每個請求都在伺服端渲染，再由瀏覽器端 vue-router hydration 接管。支援多語（zh-TW / en / ja / de / fr，vue-i18n）。

## Project goals / 專案目的

- **平行搬移**：把 `vue.vTaiwan-neo`（現行官網）的頁面與功能逐頁移植到本 SSR 專案。尚未實作的頁面先以 placeholder（回 404）佔位，逐步替換。
- **套用新視覺**：以 `vtaiwan-design-system` 為視覺唯一來源，**只收斂 design token** 進 `src/styles/app.css`，用 token / Tailwind 工具類別，不硬寫顏色數值。
- **動態功能策略**：SSR 出靜態骨架，資料在瀏覽器端 hydration 後才抓；歷史議題讀取站內 JSON，跨網域來源（Mastodon 貼文、Medium／Substack RSS）走 Worker 上的 `/api/*` proxy 避免 CORS，登入則以 Firebase Google 登入在瀏覽器端進行。
- **多 repo 工作區**：本專案與 `../vtaiwan-design-system`（視覺參考）、`../vue.vTaiwan-neo`（功能／內容來源，`2026-new-UI` 分支）並列於同一 workspace（見 `vTaiwan-hono.code-workspace`）。`./pull-all.sh` 會依序 `git pull` 這三個 repo。

> 本專案之後**可能**把成果回貢獻到 `vue.vTaiwan-neo` 的 `2026-new-UI` 分支，但現階段為單向取材，尚未定義回饋流程。

## Routes / 路由

路由表的唯一來源是 `src/router/routes.server.ts`（SSR 與 client 共用）。

### 頁面 / Pages

| Route                | Status | EN                                                                   | 中文                                                   |
| -------------------- | ------ | -------------------------------------------------------------------- | ------------------------------------------------------ |
| `/`                  | 200    | Home — dark hero, three civic colors                                 | 首頁 — 黑底 Hero、三種公民色                           |
| `/about`, `/intro`   | 200    | About page                                                           | 關於頁                                                 |
| `/topics`            | 200    | Archived topic list — loaded from static JSON after hydration        | 歷史議題列表；hydration 後讀取站內 JSON                |
| `/topic/:id`         | 200    | Archived topic detail — progress, timeline, slides                   | 歷史議題詳情：進度、時間軸、簡報                       |
| `/polis`             | 200    | Polis embed                                                          | Polis 頁                                               |
| `/blogs`             | 200    | Blog list — Medium / Substack RSS via `/api/proxy`                   | 部落格列表，經 `/api/proxy` 取 RSS                     |
| `/newsletters`       | 200    | Newsletter list                                                      | 電子報列表                                             |
| `/newsletters/:slug` | 200    | Newsletter detail                                                    | 電子報單篇                                             |
| `/mastodon`          | 200    | Mastodon timeline (`g0v.social` `#vtaiwan`) via `/api/mastodon`      | Mastodon 貼文牆，經 `/api/mastodon` 取得               |
| `/faq`               | 200    | FAQ                                                                  | 常見問題                                               |
| `/contributors`      | 200    | Contributors; GitHub links for consenting core members               | 貢獻者；僅為已同意的核心成員加入 GitHub 連結           |
| `/profile`           | 200    | Profile — Firebase Google login, client-side only                    | 個人頁；Firebase Google 登入，僅瀏覽器端               |
| `/word/:w`           | 200    | Dynamic page; `og:image` is `https://www.moedict.tw/{w}.png`         | 動態頁；`og:image` 為 `https://www.moedict.tw/{w}.png` |
| `/hundred`           | 200    | 10×10 grid (1–100), multiples highlighted; hydrated interactive page | 百數表（10×10，1～100）、倍數著色；hydration 後可互動  |
| `/privacy`           | 200    | Privacy policy                                                       | 隱私權政策                                             |
| `/terms`             | 200    | Terms of service                                                     | 服務條款                                               |
| `/meetups`, `/404`   | 404    | Placeholders — routed to `NotFound`, awaiting migration              | 尚未搬移的頁面，暫以 `NotFound` 佔位、回 404           |
| `*`                  | 404    | Unknown page-like URLs → `NotFound`                                  | 未知的頁面 URL 交給 `NotFound`                         |

### API（純 Hono，不走 SSR）/ API endpoints

| Route             | EN                                                             | 中文                                 |
| ----------------- | -------------------------------------------------------------- | ------------------------------------ |
| `/api/hello`      | Returns `Hello World!`                                         | 回傳 `Hello World!`                  |
| `/api/proxy?url=` | RSS proxy — allow-list: `medium.com`, `vtaiwantw.substack.com` | RSS 代理，白名單：Medium、Substack   |
| `/api/mastodon`   | `g0v.social` `#vtaiwan` timeline (needs `MASTODON_TOKEN`)      | Mastodon 貼文（需 `MASTODON_TOKEN`） |

靜態檔（路徑含副檔名）交給 `ASSETS` 綁定 / Static files are served via the `ASSETS` binding.

### 歷史議題快照 / Topic archive

`public/history/topics.json` 是清單與路由索引，`public/history/topics/<id>.json` 保存各議題的公開貼文內容。資料取自 `talk.vtaiwan.tw` 的 `meta-data` 分類，快照日期為 2026-12-24，共 35 筆可瀏覽議題與 1 筆不顯示的「網站基本設定」。索引一律標為「歷史案件」，原始貼文保留當時的時程。站內不再呼叫 Discourse API；時程中的外部參考連結仍可選擇開啟。

### 當前議題索引（#175）

`public/current-topics.json` 是與歷史快照分離的靜態索引。以下為建議格式（範例僅示意，不代表已發布的當前議題）。空陣列不顯示任何當前議題；實際議題由維護者確認後填入，歷史索引與收藏不變。

```json
[
  {
    "title": "當前議題名稱",
    "description": "議題簡介",
    "status": "意見徵集",
    "cover": "",
    "embedUrl": "https://civic.vtaiwan.tw/embed/issues/1?view=briefing&theme=light"
  }
]
```

狀態使用既有的「即將開始」、「意見徵集」、「研擬草案」、「送交院會」。依 JSON 順序顯示，首頁最多三筆，完整清單於 `/topics` 獨立區塊；`/topic/civic-<id>` 只讀當前索引（保留此命名空間），與歷史議題 ID 不共用。重複或無效列不加入；封面接受 HTTPS 或本站絕對路徑，其他值不顯示。Civic Talk 嵌入只接受官方 HTTPS `/embed/issues/<id>` 及官方參數，依當前介面語言顯示，並提供框外主站連結。使用官方[唯讀嵌入規格](https://github.com/g0v/civic-talk-hono/blob/main/docs/embed-mode.md)，不開啟腳本、表單或寫入權限。

### Civic Talk 濫用回報裁判

管理後台的 Civic Talk 濫用回報保留「誤報・停權回報者」與「確認濫用・停權張貼者」，另提供兩種不停權裁判，供輕微情節與測試項目使用。所有裁判仍需 super-admin 與有效二次驗證。

審核表格採固定欄寬並允許長信箱、網址與操作文字換行，桌面可在視窗內查看全部欄位。說明欄保留全文與換行，最大高度由既有 spacing token 計算，超出部分在說明區內捲動；可用 Tab 聚焦後以鍵盤捲動。手機版維持逐筆堆疊排列。

`PATCH /api/admin/civic-talks/abuse-reports/:id/resolve` 接受 `action: "false_report" | "confirmed_abuse"`，以及可選的布林欄位 `banUser`。未指定或為 `true` 時維持原本停權流程；明確傳入 `false` 時不變更任何帳號的停權狀態（也不解除既有停權）。誤報仍解除內容標記並結案為 `resolved_false`；確認濫用仍標記內容違規並結案為 `resolved_abuse`。已結案回報不可再次裁判（409）。

## Stack / 技術棧

- [Hono](https://hono.dev) — Worker 與路由 / the worker & router
- [Vue 3](https://vuejs.org) + `@vue/server-renderer` + [Vue Router](https://router.vuejs.org) — SSR + hydration 後的 SPA 路由
- [vue-i18n](https://vue-i18n.intlify.dev) — 多語（zh-TW / en / ja / de）/ i18n
- [VitePlus](https://viteplus.dev)（`vp`）+ `@vitejs/plugin-vue` + `@cloudflare/vite-plugin` — 建置、開發、測試、format/lint / build, dev, test, fmt & lint。本專案的 `vite` 指向 `@voidzero-dev/vite-plus-core`。
- [Tailwind CSS v4](https://tailwindcss.com) — 樣式，以獨立 CLI 編譯輸出到 `public/styles.css` / styling via standalone CLI
- [Firebase](https://firebase.google.com) — Google 登入（僅瀏覽器端）/ Google sign-in, client-side only
- [lucide-vue-next](https://lucide.dev) — 圖示 / icons
- [Wrangler](https://developers.cloudflare.com/workers/wrangler/) — 部署 / deploy（Cloudflare Workers）

## Layout / 目錄結構

```
src/
├── index.ts             # Hono worker entry — /api/*, static assets, SSR fallback / Worker 入口
├── app.ts               # createSSRApp + vue-router + vue-i18n factory / 建立 app、router、i18n
├── App.vue              # RouterView root / router 根元件
├── router/
│   ├── routes.server.ts # route table（SSR + client 共用，靜態 import 元件）/ 路由表本體
│   ├── routes.ts        # statusForRoute / headForRoute helpers（已加 LemmaScript 注解）
│   ├── nav-links.ts     # NavBar / Footer 連結的單一來源 / single source for nav & footer links
│   └── routes.runtime.d.ts # `#routes-runtime` alias 的型別 / types for the alias
├── ssr/
│   ├── render.ts        # renderToString → full HTML page / 產出完整 HTML
│   └── heads.ts         # per-route <title> / OG meta builders / 各路由的 head
├── views/               # 頁面 / pages
│   ├── Home.vue、About.vue、TopicsView.vue、TopicDetailView.vue、PolisView.vue
│   ├── Blogs.vue、Newsletters.vue、NewsletterDetail.vue、Mastodon.vue
│   ├── FaqView.vue、ContributorsView.vue、ProfileView.vue
│   └── Word.vue、HundredChart.vue、Privacy.vue、Terms.vue、NotFound.vue
├── components/
│   ├── admin/              # 後台二次驗證 / step-up authentication
│   │   └── civicTalk/      # 公民討論管理 / civic talk management
│   ├── jitsi/              # 即時會議 / meetings
│   ├── layout/             # AppNavBar、AppFooter 等應用外框 / app layout
│   ├── topicDetail/        # 議題詳情 / topic details
│   ├── transcription/      # 逐字稿 / transcripts
│   └── ui/                 # UiSearchInput 等共用元件 / shared UI
├── lib/
│   ├── topic-history.ts # 站內歷史議題快照讀取 / static topic archive loader
│   ├── firebase.ts      # Firebase app + Google auth（僅瀏覽器端）/ client-side only
│   └── newsletters.ts   # 電子報資料 / newsletter data
├── data/
│   ├── faqs.ts、contributors.ts  # 靜態內容 / static content
├── i18n/
│   └── index.ts         # createAppI18n + locale 偵測/持久化（僅瀏覽器端）/ i18n factory
├── l10n/                # 翻譯 JSON（四檔同步）/ translation JSON (keep in sync)
│   ├── zh-TW.json、en.json、ja.json、de.json
├── tests/
│   └── links.test.ts    # 連結完整性測試（`npm run test`）/ link-integrity tests
├── client/
│   └── app-entry.ts     # browser entry — hydrate + sync head after navigation / hydration 入口
├── styles/
│   └── app.css          # Tailwind v4 source — @theme design tokens / 樣式與 token 來源
└── **/*.dfy             # LemmaScript / Dafny 驗證基底（見下方章節）
vite.config.ts           # server build (Worker) + test / lint / fmt 設定
vite.client.config.mts   # client build — hydration bundle only / 僅輸出 hydration bundle
wrangler.jsonc           # Cloudflare Workers config / Cloudflare 設定
pull-all.sh              # git pull this repo + sibling repos / 同步本專案與 sibling repo
public/                  # static assets, served via ASSETS binding / 靜態資源
├── styles.css           # generated — gitignored / 自動產生，不納入版控
├── js/app-<build-id>.js  # generated — gitignored / 自動產生，不納入版控
├── js/app.css           # generated — gitignored / 自動產生，不納入版控
├── img/, assets/        # icons, logo / 圖示與 logo
└── favicon.ico
```

## i18n / 多語系

**EN:** Four locales — `zh-TW` (default), `en`, `ja`, `de` — served through vue-i18n. UI strings must go through translations (`$t('key')` in templates; `const { t } = useI18n()` in `<script setup>`); don't hard-code display text. **When you add any UI string, add the same key to all four files** `src/l10n/{zh-TW,en,ja,de}.json`. A per-request i18n instance is created in `createAppI18n` (see `src/i18n/index.ts`) to avoid SSR cross-request state leakage; locale detection / persistence (`localStorage`, `navigator`) runs **only in the browser**. Users switch locale via `LanguageSwitcher.vue`.

**中文：**四種語言 — `zh-TW`（預設）、`en`、`ja`、`de`，走 vue-i18n。介面文字一律用翻譯（模板 `$t('key')`；`<script setup>` 內 `const { t } = useI18n()`），不要寫死。**新增任何介面文字時，`src/l10n/{zh-TW,en,ja,de}.json` 四個檔都要加上相同 key**，值各自翻譯。i18n 於 `createAppI18n`（見 `src/i18n/index.ts`）每請求新建實例，避免 SSR 跨請求狀態污染；語言偵測與持久化（`localStorage`、`navigator`）只在瀏覽器端執行。使用者透過 `LanguageSwitcher.vue` 切換語言。

德文由 AI 初譯，供德語場合簡報使用，後續可依母語者回饋校對。桌面／手機導覽、頁尾及會議轉錄選單皆提供 `🇩🇪 deutsch`；瀏覽器 `de-*` 偏好與已儲存的 `de` 均可自動套用。FAQ 靜態內容也須在 `src/data/faqs.ts` 同步翻譯。SSR 仍使用預設繁體中文，於 hydration 後切換，不新增語系路由。會議德文轉錄沿用現有 Workers AI 流程，德文原文附自動繁中翻譯。

## Generated assets / 自動產生的靜態檔

下列檔案**不納入 Git**（見 `.gitignore`），clone 後需自行建置：

| File                          | Command / 產生方式                                                           |
| ----------------------------- | ---------------------------------------------------------------------------- |
| `public/styles.css`           | `vp run build:css` — Tailwind CLI，來源 `src/styles/app.css`                 |
| `public/js/app-<build-id>.js` | `vp run build` — 瀏覽器 hydration bundle；SSR 與分包匯入共用同一個帶版本檔名 |
| `public/js/app.css`           | 同上 client build 一併輸出                                                   |

**EN:** After `git clone`, run `vp install` then `vp run build` (all three) or `vp run dev` (builds `styles.css` and starts the dev server). Use the full production build to give both the Worker and the client bundle the same build ID. `vp run deploy` runs that build before deployment.

**中文：**`git clone` 後先 `vp install`，再 `vp run build`（一次產生上述三個檔），或 `vp run dev`（編譯 `styles.css` 並啟動開發伺服器）。正式建置須讓 Worker 和瀏覽器 bundle 共用同一個 build ID。`vp run deploy` 會先完整建置再部署。

```bash
vp install
vp run build           # styles.css + Worker bundle + public/js/app-<build-id>.js + app.css
# 或只編譯樣式：
vp run build:css
```

## Develop / 開發

```bash
vp install
vp run dev           # 本機跑 Worker，D1 使用本機模擬資料庫，含 HMR
vp run dev:remote    # 本機跑 Worker，但 D1 連線到遠端資料庫
vp preview           # 預覽 production build，D1 連線到遠端資料庫
vp run watch:css     # (另開終端機) 監看 .vue 變更並即時重編 Tailwind 樣式
vp check --no-fmt --no-lint # 型別檢查 / type-check
vp test              # 連結完整性測試 / link-integrity tests
vp check             # format + lint + typecheck 一次到位 / all three at once
```

專案鎖定 Vite+／`@voidzero-dev/vite-plus-core` 為 `1.5.1`，Vitest override 為其內建的 `5.1.0`；升級時三者須同步，否則 build 會因 core 版本不符而中止。LemmaScript 保持 `0.5.13`。伺服器設定沿用 `vite.config.ts`（`1.1.0` 曾實測 formatter 自動探索漏掉 `.mts`；未驗證新版本是否修復），client build 仍由命令明確指定 `vite.client.config.mts`。

> **EN:** `vp run dev` rebuilds `public/styles.css` once on start. It uses local D1 simulation by default; use `vp run dev:remote` only when you need the remote D1 data. When you add or change Tailwind classes in `.vue` files during a session, run `vp run watch:css` in a second terminal so the stylesheet stays in sync.
>
> **中文：**`vp run dev` 啟動時會重新編譯一次 `public/styles.css`，預設使用本機 D1 模擬資料庫；需要遠端資料時才用 `vp run dev:remote`。開發過程中若在 `.vue` 增修 Tailwind class，請另開終端機跑 `vp run watch:css`，樣式才會即時更新。

### Dependency security / 相依套件安全

- `better-auth` 最低版本為 `1.7.16`，配套 adapter 由套件相依同步更新，涵蓋 [OAuth state／Magic Link 帳號接管](https://github.com/advisories/GHSA-965c-763c-88jm)、[OAuth Proxy 帳號接管](https://github.com/advisories/GHSA-r4xp-prcw-77qf)、[裝置登入確認資訊不足](https://github.com/advisories/GHSA-q84f-53jg-9ppm)及 [PostgreSQL rate-limit 競態](https://github.com/advisories/GHSA-44jh-23m7-hpcf)修補，並補上 [OAuth 未驗證 email 被視為已驗證](https://github.com/better-auth/better-auth/security/advisories/GHSA-9hm7-xhfp-cx58)與 [admin 修改電話號碼的權限缺口](https://github.com/better-auth/better-auth/security/advisories/GHSA-g95c-wqvr-8c3j)。目前只啟用 Google／GitHub 社群登入與 admin plugin，未啟用 Magic Link、OAuth Proxy 或裝置登入，資料庫為 D1。
- `vue-i18n` 最低版本為 `11.4.26`。`11.4.22` 修補 [SSR 翻譯未關閉元素](https://github.com/intlify/vue-i18n/security/advisories/GHSA-786j-gfwp-vhm5)，但該修補引入的 [SVG／MathML 自閉合 style 標籤 XSS](https://github.com/intlify/vue-i18n/security/advisories/GHSA-c5hr-7299-fgvf)直到 `11.4.26` 才修正。漏洞條件為啟用 `escapeParameter` 並將翻譯當 HTML 渲染；本站未啟用該選項，仍將相依版本提高至修補版。
- `hono` 最低版本為 `4.13.23`，涵蓋 [TrieRouter 受限參數匹配錯誤](https://github.com/honojs/hono/security/advisories/GHSA-586x-c76g-h528)、[特殊 HTTP method 造成原型污染](https://github.com/honojs/hono/security/advisories/GHSA-656w-x92q-369m)與 [Bun 無 host URL 路徑解析錯誤](https://github.com/honojs/hono/security/advisories/GHSA-mhwf-w6q6-q58w)修補。這些公告各有特定 router／middleware／執行環境條件，不能僅憑套件版本推定本站可被利用。
- 安全盤點須同時核對上游公告與鎖定版本；`vp exec npm audit` 回報零漏洞，不代表鎖定版本未受上游公告影響。
- `vue`、`@vue/server-renderer` 與 `@vue/compiler-sfc` 的最低版本同步提高至 `3.5.46`，讓 `@vue/shared` 涵蓋 [SSR 屬性與 prop 名稱快取 DoS](https://github.com/vuejs/core/security/advisories/GHSA-4vq7-jqv7-j374)修補；漏洞需要不受信任的物件鍵進入 SSR 屬性，目前未確認本站有此輸入路徑。
- `undici` override 為 `^7.30.4`，涵蓋 [7.30.2](https://github.com/nodejs/undici/releases/tag/v7.30.2) 與 [7.30.4](https://github.com/nodejs/undici/releases/tag/v7.30.4) 的 TLS、DoS 與快取安全修補。此套件目前由 Miniflare 引入，屬本機開發／預覽工具鏈，正式 Worker 使用平台提供的 fetch。
- 從 `1.6` 直接升到本次版本，既有社群帳號不需新增 `issuer` 欄位；該要求已在 `1.7.3` 撤回，見 [1.7 升級指南](https://better-auth.com/docs/guides/1-7-upgrade-guide#account-identity-keeps-the-provider-key)。升級前已發起但尚未完成的 OAuth 登入須重新開始。
- Vite+ `1.5.1` 修補[未驗證套件管理器下載造成的程式碼執行](https://github.com/advisories/GHSA-5qr3-w62x-jmwx)與[registry 版本字串造成的 shell 命令注入](https://github.com/advisories/GHSA-p79r-mf8q-r78h)。
- `@ts-morph/common` 專屬 override 將 `minimatch` 提高至 `^11.0.11`，涵蓋既有 [glob pattern 放大 DoS](https://github.com/advisories/GHSA-g3hv-75wg-m249)，並修補[萬用字元編譯的平方時間](https://github.com/advisories/GHSA-cf2h-pxjq-68xw)、[escape 字面值匹配錯誤](https://github.com/advisories/GHSA-c859-jr93-m5j4)、[全域 pattern cache 記憶體耗盡](https://github.com/advisories/GHSA-hqmv-qgp3-jx75)與 [`defaults()` 繼承選項造成 matcher cache poisoning](https://github.com/isaacs/minimatch/security/advisories/GHSA-2mvf-44v5-7m6v)。此消費端只使用仍保留的 `minimatch()` API；不要為了 audit 建議將 LemmaScript 降至 `0.0.1`，也不要順帶升級既有 `0.5.13` proof 工具鏈。
- `ws` override 為 `^8.23.0`，修補[自動 pong 回應無界緩衝造成的記憶體耗盡](https://github.com/advisories/GHSA-37g9-w4hg-h9qr)。Cloudflare Vite plugin、Miniflare 與 Vitest 的 WebSocket 相依均維持 8.x；不採用 audit 建議的 Cloudflare 工具降級。
- `brace-expansion` 不再設全域 override：`minimatch 11` 要求 `^5.0.12` 的具名 `expand` API，舊 `^2.1.7` override 會讓 `*.{ts,js}` 在 CommonJS 呼叫時出現 `TypeError`，也不符合 ESM 匯入契約。讓 minimatch 自行選用相容版本，不以 audit 綠燈替代 API 相容性驗證。
- 修改上述相依設定後，除了 `vp exec npm audit`、`vp run lemma:gen` 與 `vp run lemma:check`，還須實跑 minimatch 的 ESM／CommonJS 大括號 pattern，以及 ts-morph `Project.getSourceFiles()`／`Directory.getSourceFiles()` 的大括號篩選，包含匹配、不匹配、巢狀大括號與排除條件；一般 proof 輸入未必涵蓋 brace expansion。

### Verify / 驗證（改完必做）

1. `npm run typecheck` — 應為零錯誤 / zero errors.
2. `npm run test` — 連結完整性測試全數通過 / all link-integrity tests pass.
3. `npm run build` — 確認 CSS + server + client 都能成功建置 / all builds succeed.
4. `npm run dev` 目視 — 確認 SSR 首屏正確、hydration 無 mismatch 警告（檢查 devtools console）。

### Tests / 測試

`src/tests/links.test.ts`（`vp test`，設定見 `vite.config.ts` 的 `test` 區塊）用真實路由表建 memory-history router，逐一 `router.resolve()`：

- `navLinks`（NavBar）與 `footerInternalLinks`（Footer）的每條站內連結都必須解析到已定義的 route（`name !== "not-found"`）——`/meetups` 這類 placeholder 回 404 但有具名 route，仍算有效連結。
- NavBar 需涵蓋所有主要內容頁，Footer 需涵蓋 `/privacy`、`/terms`。

連結的單一來源是 `src/router/nav-links.ts`；新增導覽／頁尾連結請改那裡，測試會自動涵蓋。

**EN:** `src/tests/links.test.ts` resolves every NavBar / Footer internal link against the real route table, so a dead link fails CI. Links live in `src/router/nav-links.ts` (single source) — add there and the test picks it up automatically.

> **尚未涵蓋**：SSR 輸出 / hydration 一致性的煙霧測試，日後視需要再導入。

## Formal Verification / 形式驗證（LemmaScript）

關鍵的純函式已加上 [LemmaScript](https://viteplus.dev/) `//@ ` 形式不變量，可透過 [Dafny](https://dafny.org/) 機器驗證。

Key pure functions are annotated with [LemmaScript](https://viteplus.dev/) `//@ ` invariants and can be formally verified via [Dafny](https://dafny.org/).

### 已加注的檔案 / Annotated files

| 檔案 / File            | 不變量 / Invariants                                                                                                                      |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `src/ssr/heads.ts`     | `buildOg` → 恆輸出 10 個 MetaEntry；`headFor*` → title 非空、`meta.length === 10`；`renderHeadTags` → output 含 charset、title、viewport |
| `src/i18n/index.ts`    | `isSupportedLocaleCode` ↔ value ∈ `{"zh-TW","en","ja","de"}`（1 VC）；瀏覽器偏好偵測不作形式標注                                         |
| `src/router/routes.ts` | `statusForRoute` → 回傳 meta.status 或 200；`headForRoute` → 恆回傳合法 HeadConfig                                                       |

### 執行 / Commands

```bash
# 重新從 TS 生成 Dafny 驗證基底（不需要安裝 Dafny）
# Regenerate .dfy.gen from annotated TS — no Dafny needed
npm run lemma:gen

# 跑 Dafny 驗證（需另外安裝 Dafny >= 4.x）
# Run Dafny verification — requires Dafny >= 4.x
npm run lemma:check
```

**安裝 Dafny / Install Dafny：** 見 [dafny.org/dafny/Installation](https://dafny.org/dafny/Installation)。`lsc` 本身由 `npm install -g lemmascript` 安裝，已包含在本機環境。

### 檔案角色 / File roles

| 檔案               | 追蹤           | 說明                                  |
| ------------------ | -------------- | ------------------------------------- |
| `src/**/*.dfy`     | ✅ git tracked | 驗證基底 + 可加入 proof additions     |
| `src/**/*.dfy.gen` | 🚫 gitignored  | 每次 `lemma:gen` 自動重生，不納入版控 |

### 加注語法速查 / Annotation syntax

```typescript
function foo(x: string): Result {
  //@ verify          // 標記此函式進行驗證 / opt in for verification
  //@ requires x.length > 0
  //@ ensures \result.field === 10
  //@ autohavoc       // 將不可建模的外部呼叫（如 t()）抽象為任意值
  //@ contract 自然語言說明函式意圖（prover 忽略，lsc extract 使用）
  ...
}

while (condition) {
  //@ invariant i >= 0 && i <= arr.length
  //@ decreases arr.length - i
  ...
}
```

完整語法見 [LemmaScript SPEC.md](https://github.com/midspiral/LemmaScript/blob/main/SPEC.md)。

## Deploy / 部署

正式站網域為 `https://www.vtaiwan.tw`，由 `wrangler.jsonc` 的 `routes` 設定 Custom Domain。

部署前，將 Worker 環境變數 `BETTER_AUTH_URL` 設為 `https://www.vtaiwan.tw`，並在 OAuth 供應商後台設定正式站的 callback：

- Google：`https://www.vtaiwan.tw/api/auth/callback/google`
- GitHub：`https://www.vtaiwan.tw/api/auth/callback/github`

`createAuth.ts` 以 `BETTER_AUTH_URL` 建立登入服務；`wrangler.jsonc` 啟用 `keep_vars`，部署會保留既有遠端變數，因此切換網域時須同步更新此值。`.dev.vars` 僅供本機開發，應使用本機 Worker 網址，不會自動上傳為正式站設定。

```bash
vp run deploy       # 完整 build（含 hydration bundle）+ wrangler deploy
```

### RealtimeKit 視訊設定

部署前確認 `RTK_HOST_PRESET` 和 `RTK_PARTICIPANT_PRESET` 是不同的 preset。管理員 preset 應能直接入場並接受候會請求；一般成員 preset 必須設 `waiting_room_type: ON_PRIVILEGED_USER_ENTRY`（管理員入場時加入）和 `accept_waiting_requests: false`。請更新**原有**一般成員 preset，而非只建立另一個，避免既有權杖仍指向可直接入房的設定。設定不符時 Worker 不會再為一般成員簽發權杖。

新發的入會權杖有效期限為四小時，既有權杖的到期時間不變。短暫斷線由 SDK 先嘗試重連。頁面從首次收到斷線事件起保留五分鐘恢復時間，重複斷線通知不會延長期限。每次手動加入成功後，若 SDK 回報 `failed`，頁面最多自動重新申請一次權杖，重新初始化仍沿用原期限。主動離開、被踢、遭拒或散會都不會觸發重新申請。

自動重新申請時，Worker 會驗證登入身分、權限、原場次仍在進行，以及原連線的 `peerId`、帳號與 preset。若 Cloudflare 已記錄離場，距離離場須未滿五分鐘。一般成員仍須有主持人在場（409）。無法確認原出席紀錄、已逾期或場次已變更時不簽發恢復權杖（410）。SDK 回報入場時頁面也會核對場次，若已換場就立即離會。手動加入仍依原規則處理，五分鐘期限不會撤銷四小時權杖。

請在沒有會議時換用新的 `RTK_MEETING_ID` 並停用舊房，或在 Cloudflare 撤銷舊房的既有入會權杖後再上線；這會讓舊權杖無法在新版規則外繼續使用。

部署驗收請用管理員與一般成員帳號：先確認空房不能由一般成員開啟；管理員入場後可加入；最後一位管理員離開時，既有成員仍在房內、其他人不能新加入，管理員回來才恢復。另請在未加入本站視訊時開啟紫麥，確認可搭配備援 Google Meet 使用；本站全體散會後，仍開著的頁面會停止當輪錄音並送完剩餘音段，之後可手動重新啟動。

## Adding a page / 新增頁面

**EN**

1. Create a `.vue` file in `src/views/`.
2. Add a `headForX(...)` function in `src/ssr/heads.ts`.
3. Add a vue-router route in `src/router/routes.server.ts` (**static import** the component — not lazy — so it bundles into SSR and hydration matches), set `meta.status`, and remove it from `placeholderPaths` if present:

   ```ts
   {
     path: '/foo',
     name: 'foo',
     component: FooView,
     meta: { status: 200 },
   }
   ```

4. Add a `case` for the route name in `headForRoute(...)` in `src/router/routes.ts`.
5. If the page belongs in the nav or footer, add the link to `src/router/nav-links.ts` — `npm run test` then covers it.
6. Add the page's UI strings to all four `src/l10n/{zh-TW,en,ja,de}.json` files.
7. Use `<RouterLink>` for internal links so navigation stays inside the hydrated app.

**中文**

1. 在 `src/views/` 新增 `.vue` 檔。
2. 在 `src/ssr/heads.ts` 新增 `headForX(...)` 函式。
3. 在 `src/router/routes.server.ts` 新增 route（元件用**靜態 import**、非 lazy，SSR 打包與 hydration 一致需要），設 `meta.status`，若原本在 `placeholderPaths` 就移除。
4. 在 `src/router/routes.ts` 的 `headForRoute(...)` 補上對應 `case`。
5. 若要出現在導覽列／頁尾，把連結加進 `src/router/nav-links.ts`——`npm run test` 就會自動涵蓋。
6. 把頁面的介面文字補進 `src/l10n/{zh-TW,en,ja,de}.json` 四個檔。
7. 站內連結使用 `<RouterLink>`，導覽才會留在 hydrated app 裡。

## Hydration + vue-router / 全站 hydration

**EN:** Hono keeps `/api/*` endpoints and static asset handling. All page-like GET requests are rendered through `src/ssr/render.ts`: the server creates a memory-history router, pushes the incoming URL, renders the matched view, injects `/src/client/app-entry.ts` in dev or `/js/app-<build-id>.js` in production, and returns the route status. After hydration, Vue Router uses `createWebHistory()` so internal navigation does not reload the document.

**中文：**Hono 保留 `/api/*` 與靜態檔處理。所有像頁面的 GET 請求都走 `src/ssr/render.ts`：伺服器建立 memory-history router、push 目前 URL、渲染符合的 view，開發時注入 `/src/client/app-entry.ts`，正式環境注入 `/js/app-<build-id>.js`，並回傳該 route 狀態碼。Hydration 後 Vue Router 使用 `createWebHistory()`，站內導覽不會重新載入整份文件。

> **SSR 安全**：任何在 SSR 期間執行的程式碼都不得碰 `window` / `document` / `localStorage` / `navigator`，且每請求要用獨立實例。詳見 [`AGENTS.md`](./AGENTS.md)。

## Dynamic HEAD / 動態 `<head>`

**EN:** Each route builds a `HeadConfig` (title + meta) before rendering. `/word/:w` sets `og:image` to `https://www.moedict.tw/{w}.png` — see `headForWord` in `src/ssr/heads.ts`. The client re-syncs `document.title` / meta after each navigation (see `syncHead` in `app-entry.ts`).

**中文：**每個路由在渲染前會組出 `HeadConfig`（標題與 meta）。`/word/:w` 會把 `og:image` 設成 `https://www.moedict.tw/{w}.png`，見 `src/ssr/heads.ts` 的 `headForWord`。瀏覽器端每次導覽後會重新同步 `document.title` 與 meta（見 `app-entry.ts` 的 `syncHead`）。

## Styling — Tailwind CSS / 樣式

**EN:** Styling uses **Tailwind CSS v4**. Because the worker server-renders an HTML _string_ and links a static `<link rel="stylesheet" href="/styles.css">`, Tailwind runs through its **standalone CLI** (not the Vite plugin): `src/styles/app.css` is the source, compiled to `public/styles.css`, served by the `ASSETS` binding.

- `src/styles/app.css` — `@import "tailwindcss"`, an `@theme` block exposing the vTaiwan **design tokens** consolidated from `vtaiwan-design-system` (civic colors `--color-vt-democratic-red` / `-jade-green` / `-wheat-yellow`, Noto Serif / Sans TC, type scale, spacing, radii). Prefer the `vt-*` utilities (e.g. `text-vt-democratic-red`, `bg-vt-bg-2`, `font-vt-serif`); **legacy aliases** (`democratic-red`, `font-serif`, …) are kept for existing templates. A few `@layer components` effects (hero gradient, glass header `.vt-glass`, pill buttons `.vt-btn*`, title underline `.vt-title-underline`) plus legacy `.container` / `.hundred-*` styles live here too.
- `npm run build:css` — compile + minify to `public/styles.css`.
- `npm run watch:css` — rebuild on `.vue` changes during development.
- Don't hard-code color / size values — use tokens. Don't edit the generated `public/styles.css` by hand.

**中文：**樣式採用 **Tailwind CSS v4**。由於 Worker 是伺服端渲染 HTML *字串*、再以 `<link rel="stylesheet" href="/styles.css">` 載入靜態樣式，因此 Tailwind 以**獨立 CLI**（非 Vite plugin）編譯：來源 `src/styles/app.css`，編譯成 `public/styles.css`，由 `ASSETS` 綁定提供。

- `src/styles/app.css` — `@import "tailwindcss"`、`@theme` 定義由 `vtaiwan-design-system` 收斂進來的 **design token**（民主紅 `--color-vt-democratic-red`、青玉綠 `-jade-green`、麥穗黃 `-wheat-yellow`，Noto Serif / Sans TC，字級、間距、圓角）。優先用 `vt-*` 工具類別（如 `text-vt-democratic-red`、`bg-vt-bg-2`、`font-vt-serif`）；既有樣板用的 **legacy 別名**（`democratic-red`、`font-serif` 等）已保留。另含少數 `@layer components` 效果（hero 漸層、毛玻璃 `.vt-glass`、pill 按鈕 `.vt-btn*`、標題紅底線 `.vt-title-underline`）與既有的 `.container` / `.hundred-*` 樣式。
- `npm run build:css` — 編譯並壓縮輸出到 `public/styles.css`。
- `npm run watch:css` — 開發時監看 `.vue` 變更並即時重編。
- **不要硬寫顏色 / 尺寸數值**，一律用 token；也不要手動修改自動產生的 `public/styles.css`。
- 議題內頁 `TopicProgress.vue` 的階段文字使用 `--text-vt-sm`，數字圓圈維持原字級與尺寸。

## License / 授權

MIT — 詳見 [LICENSE](./LICENSE) / see [LICENSE](./LICENSE).
