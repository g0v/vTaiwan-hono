# src/views 指引

## OVERVIEW

路由頁面協調頁面狀態、資料載入與區塊元件；路由定義集中在 `src/router/`。

## WHERE TO LOOK

- `src/router/routes.server.ts`：靜態路由、alias 與未完成路由。
- `src/router/routes.ts`、`src/ssr/heads.ts`：狀態碼及頁面 head。
- `AdminView.vue`：後台顯示流程與 step-up 狀態；Civic Talk 交由專用元件。
- `TranscriptionsView.vue`：公開逐字稿瀏覽。
- `TopicDetailView.vue`：議題頁與 `src/components/topicDetail/` 的組合。
- `JitsiView.vue`：會議狀態、iframe、逐字稿面板與子元件協調。
- `JitsiViewMeetingConnection.ts`、`JitsiViewAudioRecording.ts`：連線同步與錄音流程。
- `src/tests/ssr.test.ts`、`jitsi-capture-ws.test.ts`、`jitsi-leave.test.ts`、`audio-recording.test.ts`：相關行為。

## CONVENTIONS

- 新頁面元件放在本目錄；路由元件在 `routes.server.ts` 靜態匯入，並保持原站路徑及 alias。
- SSR 僅渲染靜態殼，動態資料於 hydration 後由 client 載入；每次 app 建立獨立 router、i18n 與 app。
- SSR 執行路徑不得直接使用 `window`、`document`、`localStorage`、`navigator`；瀏覽器副作用放在 client lifecycle 並先守衛。
- View 樣式用 `<style scoped>`；視覺值使用 `src/styles/app.css` 的 design token。
- Jitsi 子元件接收資料並發出事件；頁面持有 iframe、面板/抽屜及瀏覽器副作用。
- Jitsi 方法模組依賴頁面 Options API 狀態；保留既有方法名稱、呼叫順序與卸載清理。
- Jitsi 首屏須與 SSR 一致，之後才讀取裝置、媒體或本機偏好。
- 沉浸式整頁使用路由 `meta.fitViewport`；頁面填滿父層高度即可。

## ANTI-PATTERNS

- 不要 lazy import 路由元件、漏掉舊路徑，或在 Worker SSR 抓動態外部資料。
- 不要在模組載入時取用麥克風、通知、WebSocket、history 或其他瀏覽器 API。
- 不要讓 Jitsi 子元件另建會議/錄音狀態，也不要在頁面自行計算 viewport 高度。
- 不要用顯示層取代登入或 Worker 權限檢查。

## 驗證

- View 變更執行 `vp check`、`vp test`；路由變更另加 `vp run build`。
- SSR 狀態與參數路由由 `src/tests/ssr.test.ts` 覆蓋；互動變更需檢視實際頁面。
