# 專案知識庫

**Generated:** 2026-12-13
**Commit:** `6dc5040`
**Branch:** `main`

## OVERVIEW

本專案以 Hono、Vue 3 SSR 與 Cloudflare Workers 漸進搬移 `vue.vTaiwan.tw`。功能與內容取自 `../vue.vTaiwan-neo`（`2026-new-UI`），視覺規範只取自 `../vtaiwan-design-system`；內容單向搬移，不回饋 neo。

## STRUCTURE

```text
.
├── src/index.ts、src/app.ts       # Worker 入口、每請求 Vue app
├── src/{client,router,views}/     # hydration、路由、頁面
├── src/{components,server,lib}/   # 共用 UI、Worker API、跨端純邏輯
├── src/{ssr,i18n,l10n,tests}/     # SSR、字典、行為測試
├── src/{styles,durable-objects}/  # CSS source、MeetingRoom
├── migrations/                    # D1；auth schema 由 CLI 管理
├── public/                         # 靜態資產及生成 CSS
└── vite.config.ts                  # server build；client 設定為 .mts
```

## WHERE TO LOOK

| 工作                            | 指引                                                               |
| ------------------------------- | ------------------------------------------------------------------ |
| 元件責任、事件、管理 UI         | [`src/components/AGENTS.md`](./src/components/AGENTS.md)           |
| 頁面協調、SSR、Jitsi            | [`src/views/AGENTS.md`](./src/views/AGENTS.md)                     |
| API、Auth、權限、跨站安全與審計 | [`src/server/AGENTS.md`](./src/server/AGENTS.md)                   |
| 路由、alias、head/status        | [`src/router/AGENTS.md`](./src/router/AGENTS.md)                   |
| 測試邊界與驗收                  | [`src/tests/AGENTS.md`](./src/tests/AGENTS.md)                     |
| CSS、token、生成流程            | [`src/styles/AGENTS.md`](./src/styles/AGENTS.md)                   |
| 多語字典與 FAQ                  | [`src/l10n/AGENTS.md`](./src/l10n/AGENTS.md)                       |
| MeetingRoom 持久化與訊息        | [`src/durable-objects/AGENTS.md`](./src/durable-objects/AGENTS.md) |
| D1 與 Better Auth migration     | [`migrations/AGENTS.md`](./migrations/AGENTS.md)                   |
| SSR/app/head                    | `src/app.ts`、`src/ssr/render.ts`、`src/ssr/heads.ts`              |
| Admin/Auth 流程圖               | `design/登入與權限管理工程示意圖.svg`                              |
| 遷移內容與視覺來源              | `../vue.vTaiwan-neo`、`../vtaiwan-design-system`                   |

## CODE MAP

| 符號              | 位置                                  | 職責                                              |
| ----------------- | ------------------------------------- | ------------------------------------------------- |
| Worker `fetch`    | `src/index.ts`                        | middleware、子 app、資產/SSR 分流及 `/admin` 狀態 |
| `createVueApp`    | `src/app.ts`                          | 每請求建立獨立 app/router/i18n                    |
| `renderPage`      | `src/ssr/render.ts`                   | 輸出 SSR 靜態殼與 route status                    |
| route table       | `src/router/routes.server.ts`         | 靜態匯入頁面與 placeholder                        |
| route status/head | `src/router/routes.ts`                | 狀態與 head 分派                                  |
| hydration         | `src/client/app-entry.ts`             | client hydration 與 head 同步                     |
| Worker API/Auth   | `src/server/api/`、`src/server/lib/`  | 端點及 server-only 權限                           |
| `MeetingRoom`     | `src/durable-objects/meeting-room.ts` | 即時會議；持久資料以 D1 為準                      |

## CONVENTIONS

- 有歧義先確認。新增大結構、測試框架、SDK、Cloudflare binding，或修改 SSR 策略及重大基礎設施前，先取得使用者確認。
- SSR 每請求建立 app/router/i18n，只輸出靜態殼；動態資料與登入態在 hydration 後載入。預設 SSR locale 固定 `zh-TW`，不使用 Firebase。`/api/auth/me` 固定先於 Better Auth auth 子 app 的 catch-all 掛載。
- locale 偵測及持久化僅在瀏覽器；`zh-TW`、`en`、`ja`、`de`、`fr` 字典 key 一致，FAQ 支援相同語系。新頁面同步 route、head、各語系文字；沉浸頁使用 `meta.fitViewport`。
- 色彩、字級、間距取 `app.css` design token/工具類；View SFC 樣式原則 scoped，共用樣式放全域 CSS。識別字及技術用語用英文；註解與 commit 訊息用繁體中文；手寫 TypeScript 首行寫正體中文職責。
- Worker-only `src/server/lib/` 不可由 client 匯入；跨端純函式放 `src/lib/`。client 權限只供 UX，安全邊界在 Worker。
- Vite+（`vp`）是唯一專案介面；工具命令及依賴安裝均走 `vp`/`vp install`。Vite+、LemmaScript、Dafny 版本相依，升級前先告知。

## ANTI-PATTERNS（本專案）

- SSR 未守衛使用瀏覽器 API、跨請求共享可變 app 狀態、對動態資料做完整 SSR。`/admin` 含子路徑只能按角色改 HTTP status，HTML 必須不變；守衛不看新鮮度。
- 刪除原站路由或 alias；未完成頁應由 `placeholderPaths` 回 404，路由元件必須靜態 import，不用 lazy import 或假完成頁。
- 寫死 UI 文案或設計數值；手改 `public/styles.css`、`dist/`、`*.dfy.gen`、`worker-configuration.d.ts` 等生成物；手改由 Better Auth CLI 管理的 `migrations/auth/`。
- 提交機密，或以恆真測試、刪除/削弱失敗測試求綠燈。未獲明確要求不得 commit、push 或 deploy；紅燈不 commit。
- 呼叫舊專案外部 Worker 路由。搬移時須將 neo 與相關 Workers 接口整合進本專案；不搬 neo 的開發腳本、CI、測試 fixture。漸進增強並維持服務；每次功能變更檢查登入、資料、安全、CSP、SSR/hydration、路由及共用元件副作用。

## UNIQUE STYLES

- SSR 使用 memory history，client 使用 web history；動態資料於 mount 後載入。`/admin` 只改 status、不改 HTML。
- 多 repo 工作區含本 repo、neo（`2026-new-UI`）及 design system；`./pull-all.sh` 依序 pull，參照來源直接讀 sibling repo。開始前依 GitHub 開放 issue/milestone 判定進度，不在本指南複製易變清單。
- Conventional Commits（如 `feat`、`fix`、`chore`）以繁體中文描述。明確授權的長程無人看管工作可在 feature branch，`vp check`、`vp test` 綠燈後 checkpoint；此例外只授權 checkpoint commit，不授權 push 或 deploy，且不可直接 commit 到 main。

## COMMANDS

```bash
vp install
vp run dev
vp run build:css           # app.css 變更後重建
vp run watch:css
vp run build
vp preview
vp check --no-fmt --no-lint
vp check
vp test
vp run lemma:gen
vp run lemma:check
vp run cf-typegen
vp run deploy               # 僅使用者明確要求
```

## NOTES

### 工具鏈與驗收

版本基準：npm 12.0.2、Vite+ 1.5.1（exact）、LemmaScript 0.5.13（exact）、TypeScript ^5.6、Tailwind ^4.3、Wrangler ^4.83、Vue ^3.5、vue-i18n ^11.4。CI 固定 Dafny 4.9.0，本機需 >=4。升級 Vite+ 須同步 `vite-plus`、`vite` alias/override、內建 Vitest override；server 設定在 `vite.config.ts`，不可為 formatter 漏 `.mts` 而重排專案。

按變更驗收：文件 `vp check` 並核對引用；CSS `vp run build:css` + `vp check`，互動時目視；Vue `vp check` + `vp test`；路由 `vp check` + `vp test` + `vp run build`；l10n `vp test` + `vp check`；SSR `vp check` + `vp test` + build，改 heads 加 `lemma:gen`；proof 標注 `lemma:check` + `vp check`；依賴先 `vp install` 再 check、test、build；Vite/Wrangler check、build、test；API/掛載 check + test；Auth/Admin 依 [`src/server/AGENTS.md`](./src/server/AGENTS.md) 並更新流程圖。CI workflow 用 `actionlint` 並核對本機等價命令。完整驗收依序為 `vp check --no-fmt --no-lint`、`vp run build`、`vp run lemma:gen`、`vp check`、`vp test`；本機有 Dafny 再跑 `vp run lemma:check`，CI 必跑。互動 session 以 `vp run dev` 檢查 hydration mismatch；無人看管以 SSR smoke test 代替。`vp check --fix` 僅依專案流程使用；hydration 自動化測試尚未涵蓋，新增前先確認。

### LemmaScript / Dafny

四個既有 proof obligations：`src/ssr/heads.ts` 的 `buildOg`（title/url 非空是前置條件；驗結果長度 10，2 VCs）、`src/i18n/index.ts` 的 `isSupportedLocaleCode`（支援的 locale 代碼，1 VC）、`src/router/routes.ts` 的 `resolveRouteStatus`（回傳 200 或指定 meta status，1 VC）。標注只放函式/迴圈 body 第一行；標注函式必有 `//@ verify`，只寫 Dafny 可驗證規格，不寫 doc-only 標注。新增或修改標注須驗證為 `verified, 0 errors`；不能建模的邏輯用一般註解，必要時抽窄型別純核心。`.dfy.gen` 不手改；tracked `.dfy` 僅可新增 proof addition 行。`src/ssr/heads.dfy` 必要 addition `type MetaEntry = (string, string)` 不可刪；修改已驗證函式簽名/body 後重生 `.dfy`，補回仍需 additions。

Admin/Auth 的授權、step-up、審計、版本控制、缺口及專屬驗收依 [`src/server/AGENTS.md`](./src/server/AGENTS.md)；schema 生成規則依 [`migrations/AGENTS.md`](./migrations/AGENTS.md)。修改授權機制時同步更新 `design/登入與權限管理工程示意圖.svg`。端點層級帶 session 整合測試尚未涵蓋。
