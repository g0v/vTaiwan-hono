# src/server 指引

## OVERVIEW

Worker 專屬 Hono API、認證授權與審計；本目錄不得進入 client bundle。

## STRUCTURE

- `api/`：以相對路徑定義並 default export 的 Hono 子 app。
- `lib/`：Worker-only 認證、授權、step-up、審計與服務邏輯。

## WHERE TO LOOK

- `api/`：端點與輸入邊界；`src/index.ts`：掛載前綴及全域 middleware。
- `api/meeting.ts`：授權後轉送至 `MeetingRoom`。
- `api/transcription.ts`：逐字稿上傳、版本、還原、刪除與主 DB `/create-table` bootstrap。
- `api/auth.ts`：Better Auth handler 與 `/api/auth/me`。
- `api/admin.ts`：管理操作與審計讀取。
- `lib/authorization.ts`：角色、權限及 session context。
- `lib/createAuth.ts`、`lib/step-up.ts`：認證設定與敏感操作複核。
- `lib/audit-log.ts`、`lib/auth-audit.ts`：審計事件寫入；共享事件與 `ACTION_LABEL_KEYS` 在 `src/lib/audit-log.ts`。
- `lib/civic-talk.ts`、`api/civic-talk.ts`：Civic Talk 管理流程。
- `../tests/authorization.test.ts`、`step-up.test.ts`、`audit-log.test.ts`：權限、複核及審計契約；`audit-log.test.ts` 的 `ALL_ACTIONS` 核對事件及文案。
- `../tests/api-routing.test.ts`、`api-csrf.test.ts`、`oauth-profile-sync.test.ts`、`transcription-versions.test.ts`：掛載、跨站、OAuth 與版本 key。
- `../../design/登入與權限管理工程示意圖.svg`：Auth/Admin 流程圖。
- `../../.dev.vars.example`、`../../wrangler.jsonc`：本機設定範本與 binding。

## CONVENTIONS

- 子 app 路由寫相對路徑；掛載前綴集中在 `src/index.ts`。
- `/api/*` 全域 middleware 必須先於所有 `app.route()` 掛載。
- 每個 API 都在 `/api/` 下；動態路徑使用受限 regex，避免吃掉固定路徑。
- `corsFor` 僅掛 `GET /api/transcription/`（列表）與 `GET /api/transcription/:meeting_id/text`（全文）；不得涵蓋私人逐字稿、版本、管理端點或任何寫入，亦不啟用 credentials。
- `/api/transcription/:lang` 的允許路由 regex 必須由 `LANG_MAP` keys 生成；此站內 POST 不提供 CORS。
- client 共用的純邏輯與型別放在 `src/lib`；本目錄只供 Worker 使用。
- 權限端點以伺服器 session 與 permission 判斷，UI 顯示狀態不構成授權。
- 受保護 API 先經全域 CSRF（無 Origin／Sec-Fetch-Site 的表單寫入回 403），再依序由 `getAuthContext`（401）、`hasPermission`（403）把關；敏感操作再檢查 `context.fresh`（403、`SESSION_NOT_FRESH`）。
- `Permission` 每項都須由 Worker 端點實際檢查；移除權限同步 `src/client/auth-session.ts`、`AdminView.vue` 矩陣及各語系 `admin.perms.*`。矩陣唯讀，`topic.*` 不屬本站授權。
- `createAuth.ts` 的 `adminRoleAccess` 是 admin plugin 唯一授權來源。調整它必跑 `vp test`；角色／權限變更同步流程圖。
- Step-up 僅由 Google/GitHub OAuth 複核登入明確帶 `purpose=step-up` 簽發 15 分鐘 httpOnly HMAC cookie，並綁定新 session id；一般登入不簽發，不可用 session 年齡或前端倒數代替。`AdminStepUpAuth.vue` 必須送 purpose。
- OAuth 錯誤帳號 UI 以伺服器回報 `fresh` 判斷，不可用前端計時或 `needsStepUp` 推斷。
- WebSocket 必須先驗同源 `Origin` 再查 session；缺少 Origin 僅可走匿名流程，不得視為可信同源。
- OAuth profile 同步只保留頭像，姓名、email 與驗證狀態不覆寫使用者資料。
- `admin_audit_log` 欄位須同步新增式 migration 與 `api/transcription.ts` 的 `/create-table` bootstrap；auth schema 不在此 bootstrap。
- 新增審計事件同步 `ACTION_LABEL_KEYS`、各語系 `admin.logs.action.*` 與測試 `ALL_ACTIONS`；狀態變更端點須呼叫 `recordAudit`。
- R2 逐字稿版本 key 統一透過 `src/lib/transcription-versions.ts` 純函式建立。
- OAuth provider/plugin 變更同步 `.dev.vars.example`（若需新設定），執行 `vp check`、`vp run build`；secret 不可進版控。
- 逐字稿版本 ID/key 變更執行 `vp test`，確認 `transcription-versions.test.ts` 通過。
- Admin 權限矩陣維持唯讀；一般 admin 的 `/admin` 伺服器守衛僅按角色回應，頁面 HTML 不因角色改變。
- 已知限制：provider 已登入時複核可能零點擊完成；驗證的是任一已連結 provider，不能防止借用已解鎖裝置。端點層級帶 session 的授權整合測試尚未涵蓋；舊版逐字稿沒有版本時，首次覆蓋前無法恢復歷史內容。

## ANTI-PATTERNS

- 不要將全域 middleware 放在子 app 掛載之後；子 app 可能先回應而靜默略過防護。
- 不要讓 CORS 放行寫入、preflight、私人/版本逐字稿或管理 GET；不得回傳 credentials。
- 不要讓 GET 改變狀態；CSRF 不負責保護安全方法。
- 不要給私有／版本／管理 GET 開 CORS；CORS 不作授權，也不回傳 credentials。
- WebSocket 不可先做 session 判斷再驗 Origin；缺 Origin 只能落匿名流程。
- 不要只在前端檢查 session 或權限，也不要在 Worker handler 使用瀏覽器 API。
- 不要從 client 匯入 `src/server/lib`，或手改 Better Auth 管理的 `migrations/auth`。
- 不要用 `session.createdAt` 判 step-up，不要新增無實際 Worker 端點的孤兒 Permission。
- 不要在管理操作成功後因審計寫入失敗而回報操作失敗；不得漏記狀態變更。
- 調整 Auth/Admin 授權流程時同步更新流程圖、`.dev.vars.example`（若新增設定）及設定/契約測試。
- 新增審計 action 時同步 `ACTION_LABEL_KEYS`、各語系 `admin.logs.action.*`、`ALL_ACTIONS`；改狀態的端點須呼叫 `recordAudit`。
- 保持設計範圍：權限矩陣唯讀、`topic.*` 由外部 Discourse 管理；一般 `admin` 進 `/admin` 的伺服器端守衛僅按角色，頁面 HTML 不變。

## 驗證

- API、掛載、middleware、CORS 或授權變更執行 `vp check` 與 `vp test`。
- Auth/Admin 按範圍檢查 `api-routing.test.ts`、`api-csrf.test.ts`、`authorization.test.ts`、`step-up.test.ts`、`audit-log.test.ts`、`oauth-profile-sync.test.ts`；版本 ID/key 另跑 `transcription-versions.test.ts`。
- 更新授權流程圖；`.dev.vars.example` 與設定測試隨新設定更新。端點層級帶 session 整合測試仍未涵蓋。
