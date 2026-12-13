# migrations 指引

## OVERVIEW

維護主 D1 資料庫的逐字稿、會議與審計 schema 變更。

## WHERE TO LOOK

- `0001_add_transcription_chunks.sql`：逐字稿 chunks。
- `0002_add_admin_audit_log.sql`：管理操作審計表。
- `0003_add_meeting_tables.sql`：會議及即時逐字稿表。
- `auth/`：Better Auth 專屬 schema migration，遵循其生成流程。
- `../src/server/lib/auth-cli.ts`、`../wrangler.jsonc`：Better Auth CLI 來源及 `DB_AUTH` migration binding。
- `../src/server/api/transcription.ts`：`/create-table` 建立主 DB bootstrap schema；不負責 auth schema。
- `../src/server/`：使用資料表的 Worker API 與業務邏輯。

## CONVENTIONS

- 主目錄 migration 對應 `DB`；認證資料庫 schema 位於 `auth/`，不可混用。
- Better Auth schema 必須由 `auth-cli.ts` 呼叫 Better Auth CLI 生成；確認 `wrangler.jsonc` 的 `DB_AUTH` `migrations_dir` 指向 `migrations/auth`。
- 驗證 auth CLI 時確認生成命令使用 `src/server/lib/auth-cli.ts` 設定及 `migrations/auth` 輸出路徑；auth bootstrap 不由 `/create-table` 處理。
- 任何 auth schema 欄位變更須改生成來源後重生 migration，並確認 CLI 生成結果與 `DB_AUTH` migration 路徑一致。
- 新 migration 採新增檔案方式，保留已套用變更的歷史與順序。
- 先檢視現有查詢和資料契約，確保欄位、索引與使用端一致。
- migration 需考量既有資料；必要時以可部署的增量 schema 變更完成。

## ANTI-PATTERNS

- 不要修改或重排已存在的 migration 來改寫歷史。
- 不要手動編輯 `auth/` 內 Better Auth 管理的 schema；由其 schema 生成流程維護。
- 不要把認證表放進主 `DB`，或把逐字稿/審計資料放入 `DB_AUTH`。

## 驗證

- migration 變更檢查 SQL 與對應 Worker 查詢、型別及測試是否一致。
- 執行 `vp check`、`vp test`；部署或遠端套用不屬於本地驗證。
