# src/l10n 指引

## OVERVIEW

集中維護繁體中文、英文、日文、德文與法文的 Vue I18n 字典。

## WHERE TO LOOK

- `zh-TW.json`：翻譯基準字典，也是 `src/tests/l10n.test.ts` 的 key 比對基準。
- `en.json`、`ja.json`、`de.json`、`fr.json`：對應語系翻譯。
- `src/i18n/index.ts`：語系代碼、預設值、locale 實例與瀏覽器偏好流程。
- `src/data/faqs.ts`：獨立結構的多語 FAQ 資料。
- `src/tests/l10n.test.ts`、`i18n.test.ts`：同步與語系行為測試。

## CONVENTIONS

- 新增、刪除或改名介面 key 時，所有語系 JSON 在同一變更同步處理。
- 沿用相鄰功能的點號分層與命名；同一介面含義共用 key。
- 所有字典需有相同巢狀結構及 key；所有 leaf 值為非空字串且各語系自然翻譯。
- FAQ 不屬於一般字典 key；其內容在 `src/data/faqs.ts` 同步維護所有語系。
- 新增語言時同步檢查 `src/i18n/index.ts`、語系選擇及相關資料。
- SSR 一律建立預設 locale；偏好偵測與持久化只在瀏覽器端執行。

## ANTI-PATTERNS

- 不要只更新單一字典，或用空字串、未翻譯原文補 key。
- 不要在模板或程式碼寫死顯示給使用者的介面文案。
- 不要把 FAQ 誤放進一般字典，或把未清理的 HTML 放進一般翻譯字串。
- 不要在 SSR 模組初始化讀取瀏覽器語言、`localStorage`、`navigator` 或 `document`。

## 驗證

- 字典或 locale 結構變更執行 `vp test` 與 `vp check`。
- FAQ 變更確認所有語系齊備並執行 `vp test`。
- 修改帶 LemmaScript 標注的 i18n 核心，依根 `AGENTS.md` 的 LemmaScript / Dafny 章節驗證。
