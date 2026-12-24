# src/components 指引

## OVERVIEW

承載應用外框、跨頁共用介面與頁面專用元件；路由頁面本身位於 `src/views/`。

## WHERE TO LOOK

- `layout/AppNavBar.vue`、`layout/AppFooter.vue`：全站外框；連結資料在 `src/router/nav-links.ts`。
- `ui/UiSocialLogin.vue`：登入及個人資料共用介面。
- `transcription/TranscriptionManager.vue`：公開瀏覽及後台維護逐字稿。
- `admin/civicTalk/AdminCivicTalkManager.vue`：管理請求、分頁、二次驗證與刷新。
- [AdminCivicTalkManagerTypes.ts](./admin/civicTalk/AdminCivicTalkManagerTypes.ts)、[AdminCivicTalkManagerDates.ts](./admin/civicTalk/AdminCivicTalkManagerDates.ts)：資料型別及日期處理。
- `admin/AdminStepUpAuth.vue`：管理介面刻意重新登入以取得 step-up 狀態；共用登入 UI 為 `ui/UiSocialLogin.vue`。
- `jitsi/Jitsi*.vue`：會議設定、工具列、離開確認與逐字稿介面。
- `topicDetail/TopicDetail*.vue`：歷史議題的簡報、進度、時程與外部連結。

## CONVENTIONS

- 應用外框以 `App` 命名；共用 UI 放 `ui/` 並以 `Ui` 命名。
- 逐字稿元件以 `Transcription` 命名；頁面專用元件採 `Admin`、`Jitsi`、`TopicDetail` 等頁名前綴。
- 父層擁有共用資料、狀態及請求；子層用具型別的事件回傳使用者動作。純顯示狀態可留在子層。
- `manage` 控制逐字稿管理介面呈現；實際授權必須由 Worker API 強制。
- Civic Talk 事件與回報分頁用 `v-show` 保持掛載，以保留搜尋欄位狀態。
- Civic Talk 群組樣式由父元件 scoped 載入，`:deep()` 限定在管理區。
- View 的 SFC 使用 scoped 樣式；共用視覺規則放 `src/styles/app.css`，外觀使用 token。

## ANTI-PATTERNS

- 不要讓子元件直接修改父層資料，或各自重送同一管理請求。
- 不要把管理群組樣式提升成全站 CSS，也不要為共用樣式增加重複包裝層。
- 不要把元件名稱、`manage` 顯示狀態當成權限邊界。
- 不要在模板或元件內硬寫介面文案、顏色、字級或間距。

## 驗證

- 元件變更執行 `vp check`、`vp test`；改樣式或互動時在瀏覽器檢視受影響版面。
