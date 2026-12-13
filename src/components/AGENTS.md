# src/components 指引

## OVERVIEW

提供應用外框、跨頁共用介面與單頁專用元件；頁面入口仍在 `src/views/`。

## WHERE TO LOOK

- `layout/AppNavBar.vue`、`layout/AppFooter.vue`：全站外框；站內導覽資料在 `src/router/nav-links.ts`。
- `ui/UiSocialLogin.vue`：全站登入與個人資料頁共用，也由 `admin/AdminStepUpAuth.vue` 用於複核。
- `transcription/TranscriptionManager.vue`：公開頁瀏覽和後台維護共用；後台由 `manage` 啟用操作。
- `admin/civicTalk/AdminCivicTalkManager.vue`：公民討論分頁、請求、二次驗證與刷新；建立紀錄、回報列表與預覽分別由子元件顯示。
- `admin/civicTalk/AdminCivicTalkManagerTypes.ts`、`admin/civicTalk/AdminCivicTalkManagerDates.ts`：後台元件共用的資料型別與本地日期格式。
- `jitsi/Jitsi*.vue`：會議設定、操作列、離開確認及逐字稿介面；會議狀態仍由 `src/views/JitsiView.vue` 協調。
- `topicDetail/TopicDetail*.vue`：議題詳情的簡報、進度、時程、參與連結及討論串。

## CONVENTIONS

- 依元件前綴分目錄。應用外框元件使用前綴 `App`；跨頁共用介面元件放在 `ui/`，使用前綴 `Ui`；逐字稿元件統一用 `Transcription`；只服務一頁的元件用頁名前綴，例如 `Admin`、`Jitsi`、`TopicDetail`。
- 父層提供資料與狀態，子層以具型別的事件回傳使用者動作；只和顯示有關的狀態可留在子元件。
- 公民討論有跨子元件的表格、分頁與對話框樣式。`admin/civicTalk/AdminCivicTalkManager.css` 由父元件 scoped 載入，`:deep()` 只匹配管理區下的選擇器。
- 公民討論的事件及回報分頁用 `v-show` 保持掛載；切換分頁時要保留搜尋欄位狀態。

## ANTI-PATTERNS

- 避免從子元件直接修改父層資料或各自重送管理請求。
- 不要把公民討論群組樣式改成全站 CSS，也不要為共享樣式新增重複包裝層。
- 命名是使用範圍，不是權限邊界；管理操作仍由 API 驗證。

## 驗證

- 跑 `vp check`、`vp test`；若改動模板、樣式或互動，同時在本機瀏覽器驗證頁面及受影響的響應式狀態。
