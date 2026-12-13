# src/views 指引

## OVERVIEW

路由頁面負責協調畫面狀態、資料取得及區塊元件；路由定義集中在路由表。

## WHERE TO LOOK

- `src/router/routes.server.ts`：靜態頁面與別名；`src/router/routes.ts`、`src/ssr/heads.ts`：頁首和狀態碼。
- `AdminView.vue`：後台頁面守衛、分頁、二次驗證倒數；公民討論交給 `src/components/admin/civicTalk/AdminCivicTalkManager.vue`。
- `TranscriptionsView.vue`：公開逐字稿頁，以不帶 `manage` 的 `TranscriptionManager` 提供瀏覽。
- `TopicDetailView.vue`：根據路由決定議題，並組合 `src/components/topicDetail/TopicDetail*.vue`。
- `JitsiView.vue`：Jitsi 頁面狀態、加入與退出會議、iframe、逐字稿抽屜及子元件的事件協調。
- `JitsiViewMeetingConnection.ts`：會議日期、WebSocket 連線與逐字稿同步方法。
- `JitsiViewAudioRecording.ts`：錄音生命週期、通知與轉錄佇列方法。

## CONVENTIONS

- Jitsi 的設定、工具列與確認框由子元件接收資料並送出事件；具瀏覽器副作用的協調仍由頁面持有。
- 兩個 Jitsi 方法模組使用頁面 Options API 的狀態；維持既有方法名稱、呼叫時序與卸載清理。
- Jitsi 的 iframe 容器 ref、桌面逐字稿面板和窄版抽屜由頁面持有，便於協調高度、拖曳和焦點。
- Jitsi 先用 SSR 與 hydration 一致的首屏，再讀取裝置、媒體與本機偏好。

## ANTI-PATTERNS

- 不要在模組載入時取用麥克風、通知、WebSocket 或 history。
- 不要在子元件建立第二份會議或錄音狀態，也不要把 `fitViewport` 的高度計算搬進頁面。
- 不要從顯示層判斷替代登入或 Worker 權限檢查。

## 驗證

- 會議行為有 `src/tests/jitsi-capture-ws.test.ts`、`jitsi-leave.test.ts`、`audio-recording.test.ts`；頁面靜態渲染跑 `src/tests/ssr.test.ts`。
