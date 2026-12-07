# src/server 指引

## OVERVIEW

Worker 端 Hono API 與認證、授權、審計和 Civic Talk 服務邏輯。

## STRUCTURE

- `src/server/api`：Hono 子 app，使用相對路徑。
- `src/server/lib`：Worker-only 認證、權限、step-up、審計與業務邏輯。

## WHERE TO LOOK

- `src/server/api/meeting.ts`：Worker 到 MeetingRoom 的授權轉送。
- `src/server/api/transcription.ts`：逐字稿上傳、版本保存、還原與刪除。
- `src/server/api/auth.ts`：Better Auth handler 與 `/api/auth/me`。
- `src/server/lib/authorization.ts`：角色、權限與 session context。
- `src/server/lib/createAuth.ts`、`src/server/lib/step-up.ts`：認證設定及二次驗證。
- `src/server/lib/audit-log.ts`、`src/server/lib/auth-audit.ts`：審計事件。
- `src/server/lib/civic-talk.ts`、`src/server/api/civic-talk.ts`：Civic Talk 模型與端點。

## CONVENTIONS

- 子 app 以 default export 提供，掛載前綴集中在 `src/index.ts`。
- client 可共用的純邏輯放 `src/lib`，不可從 client 匯入本目錄的 `lib`。
- 公開 GET 的 CORS 只掛精確讀取端點；逐字稿語言路由 regex 由 `LANG_MAP` 生成。

## ANTI-PATTERNS

- 不要把全域 `/api/*` middleware 放在 `app.route()` 之後；子 app 可能先回應，使防護靜默失效。
- 不要讓未收窄的 `/:param` 與同層固定端點重疊，或用 wildcard CORS 覆蓋寫入及 preflight。
- 不要把 session 或權限判斷只留在 UI，也不要在 Worker handler 引入瀏覽器 API。
- 不要手改 `migrations/auth`；Better Auth schema 由其生成流程維護。

## 驗證

- API、掛載、中介層或 CORS 變更執行 `vp check` 與 `vp test`。
- `src/tests/api-routing.test.ts`、`src/tests/api-csrf.test.ts` 釘住路由順序及跨站邊界。
- 權限與 step-up 變更依根 `AGENTS.md` 的 Admin 專屬驗收流程處理。
