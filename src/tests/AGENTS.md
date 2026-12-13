# src/tests 指引

## OVERVIEW

使用 Vite+ test 對純邏輯、Worker API、路由、SSR 與持久化行為作可觀察驗證。

## STRUCTURE

- `helpers/fake-ws.ts`：共用 WebSocket、D1 測試替身。

## WHERE TO LOOK

- `api-routing.test.ts`、`api-csrf.test.ts`：掛載順序、CSRF、CORS 與 preflight。
- `ssr.test.ts`、`links.test.ts`：SSR 路由輸出及導覽連結。
- `l10n.test.ts`、`i18n.test.ts`：字典 key 同步與 locale 行為。
- `meeting-room.test.ts`、`jitsi-capture-ws.test.ts`：DO 持久化與即時連線。
- `authorization.test.ts`、`step-up.test.ts`、`audit-log.test.ts`：授權與審計。
- `html-sanitizer.test.ts`：不受信任 HTML 與 iframe 限制。

## CONVENTIONS

- 從 `vite-plus/test` 引入 `describe`、`it`、`expect`，斷言回應、資料持久化或廣播等外部結果。
- API 邊界測試優先使用真實 Hono app 或 Worker handler。
- 涉及文案時載入實際 locale 資料，不只檢查 key 或原始碼。
- 新增帶參數路由時，在 `ssr.test.ts` 的 `paramSamples` 提供可渲染案例。
- WebSocket 測試共用 `helpers/fake-ws.ts`，只支援明確需要的行為；未支援 SQL 應明確失敗。
- SSR smoke test 驗證伺服器可渲染，不代表真實瀏覽器 hydration 一致。

## ANTI-PATTERNS

- 不要寫恆真斷言、原始碼文字 pin、複製路由/權限清單或 mock echo。
- 不要以內部方法呼叫取代可觀察契約，也不要為了綠燈刪除、跳過或放寬失敗測試。
- 不要把 Worker 輸入測試改成只驗 mock；保留真實邊界處理。

## 驗證

- 測試改動執行 `vp test`；測試工具或型別相關改動也執行 `vp check`。
- 涉及 SSR 路由表靜態 import 或建置映射時，加跑 `vp run build`。
- SSR smoke 測試不能取代互動瀏覽器的 hydration 驗證。
