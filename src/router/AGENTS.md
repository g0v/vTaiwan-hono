# src/router 指引

## OVERVIEW

維護 SSR/client 共用路由表、導覽連結與路由狀態/head 純邏輯。

## WHERE TO LOOK

- `routes.server.ts`：所有 route record、頁面元件對應及 `placeholderPaths`。
- `routes.ts`：狀態碼、head 選擇與可驗證純核心。
- `nav-links.ts`：導覽連結資料。
- `src/ssr/heads.ts`：各頁 metadata builder。
- `src/tests/ssr.test.ts`、`links.test.ts`：路由渲染及連結完整性。

## CONVENTIONS

- 路由元件必須靜態 import，SSR 與 hydration 共用同一份 route table。
- 原站路徑與 alias 必須保留；未完成頁面登記在 `placeholderPaths` 並回 404。
- route table 管理頁面映射，`routes.ts` 管理狀態/head 邏輯，導覽資料留在 `nav-links.ts`。
- 新增頁面時同步更新 head builder 與 route-name 分派。
- 參數路由需在 `src/tests/ssr.test.ts` 提供可渲染的 `paramSamples`。
- 沉浸式頁面透過 `meta.fitViewport` 宣告，由 App 外框處理可視高度。
- LemmaScript 僅標注可被 Dafny 真正驗證的窄型別純核心；形式規則見根 `AGENTS.md` 的 LemmaScript / Dafny 章節。

## ANTI-PATTERNS

- 不要使用 lazy import、漏掉既有 URL/alias，或將路由表拆成 SSR/client 不一致的版本。
- 不要把 Vue route 型別或外部副作用塞入 LemmaScript 驗證核心。
- 不要讓 route 狀態/head 分派與靜態表的 route name 不一致。

## 驗證

- 路由變更執行 `vp check`、`vp test`、`vp run build`。
- 修改帶 `//@` 標注的核心時，依根 `AGENTS.md` 的 LemmaScript / Dafny 章節驗證。
