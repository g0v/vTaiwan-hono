# src/l10n 指引

## OVERVIEW

集中維護繁體中文、英文、日文、德文四份 Vue I18n 字典。

## WHERE TO LOOK

- `zh-TW.json`：繁體中文基準字典，也是 `l10n.test.ts` 的 key 集合基準。
- `en.json`、`ja.json`、`de.json`：對應語系翻譯。
- `src/i18n/index.ts`：locale 名稱、預設值與字典載入。
- `src/tests/l10n.test.ts`：四檔 key 完全一致及翻譯值非空的 gate。
- `src/data/faqs.ts`：FAQ 靜態內容使用獨立的 locale 結構，不在此 JSON 字典內。

## CONVENTIONS

- 新增、刪除或重命名介面文字 key 時，四個 JSON 必須在同一變更中同步。
- 沿用既有點號分層概念與相鄰功能命名；同一介面含義共用 key。
- 所有 leaf 值維持非空字串；保留 JSON 語法及各語系自然表達。
- 編輯巢狀字典時，保持相同父層路徑與物件/字串結構，避免 key flatten 後同名衝突。
- 新增的翻譯應描述相同功能和狀態；不要用英文原文填充其他語系來假裝完成翻譯。
- 新增語言需同步檢查 `src/i18n/index.ts`、locale 偵測、語系選擇元件及相關資料。
- SSR 使用預設 locale；偏好偵測與持久化由 client 流程處理。

## ANTI-PATTERNS

- 不要只更新 `zh-TW.json`，也不要以未翻譯的空字串補齊其他語系。
- 不要在 Vue 模板或程式碼硬寫顯示給使用者的介面文案。
- 不要把 FAQ 內容誤當成一般字典 key；FAQ 四語系資料位於 `src/data/faqs.ts`。
- 不要在 SSR 模組初始化時讀取瀏覽器語系或 localStorage。
- 不要把原始 HTML 片段直接放進一般字典並略過該功能既有的清理流程。

## 驗證

- 變更字典或 locale 結構後執行 `vp test`（含四檔一致性測試）與 `vp check`。
- 調整 `src/i18n/index.ts` 已標注核心時，依根 `AGENTS.md` 執行 LemmaScript 驗證。
- FAQ 靜態資料變更也須確認四個 locale 的內容齊全，並執行 `vp test`。
