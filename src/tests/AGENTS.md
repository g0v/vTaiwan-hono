# src/tests 指引

## OVERVIEW

以 Vite+ test 執行的行為測試，涵蓋純邏輯、Worker API、路由及 SSR。

## STRUCTURE

- `src/tests/helpers/fake-ws.ts`：Durable Object WebSocket 測試替身及 context。

## WHERE TO LOOK

- `api-routing.test.ts`、`api-csrf.test.ts`：API 掛載順序、CSRF 與 preflight 邊界。
- `ssr.test.ts`、`links.test.ts`：路由 SSR 輸出與導覽連結完整性。
- `l10n.test.ts`、`i18n.test.ts`：四語系 key 同步及 locale 行為。
- `meeting-room.test.ts`、`jitsi-capture-ws.test.ts`：DO 持久化與即時連線恢復。
- `authorization.test.ts`、`step-up.test.ts`、`audit-log.test.ts`：授權、二次驗證與審計。
- `html-sanitizer.test.ts`：不受信任 HTML 與 iframe allowlist。

## CONVENTIONS

- 使用 `vite-plus/test` 的 `describe`、`it`、`expect`，以外部可觀察結果表達契約。
- API 路由測試使用真實 Hono app 或實際 Worker handler，依測試目的選擇。
- 測試涉及語系文案時，直接載入 locale 資料，避免只檢查 key 或原始碼字串。
- 新增帶參數路由時，於 `ssr.test.ts` 的 `paramSamples` 提供可渲染範例。
- WebSocket 測試替身集中維護在 `src/tests/helpers/fake-ws.ts`，不要重複實作。

## ANTI-PATTERNS

- 不要寫恆真斷言、只比對原始碼文字的測試，或把測試變成路由/權限清單副本。
- 不要刪除、跳過或放寬失敗測試來取得綠燈。
- SSR smoke test 證明伺服器可渲染，不代表瀏覽器 hydration 一致。
- 測試 Worker 輸入時保留真實邊界行為；不要以 mock echo 取代對回應、狀態或副作用的斷言。

## 驗證

- 執行 `vp test`；測試或測試工具變更另執行 `vp check`。
- 路由及 SSR 測試若涉及靜態 import/build 表，依根 `AGENTS.md` 加跑 `vp run build`。
