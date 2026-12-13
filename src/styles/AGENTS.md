# src/styles 指引

## OVERVIEW

維護 Tailwind CSS 輸入檔及全站設計 token；建置輸出位於 `public/styles.css`。

## WHERE TO LOOK

- `app.css`：Tailwind source、`@theme` token 與共用 component rules。
- `package.json`：`build:css`、`watch:css` 指令定義。
- `src/components/`、`src/views/`：使用 token 的模板及 scoped 樣式。

## CONVENTIONS

- 色彩、字級、間距、圓角使用 `@theme` 中的 `--color-vt-*`、`--text-vt-*`、`--spacing-vt-*`、`--radius-vt-*` 等 token 或既有工具類。
- 延用既有 legacy token 別名，逐步改動即可，不必批次重寫既有模板。
- 共用且難以由 utility 表達的樣式放在 `@layer components`；頁面專屬樣式留在 scoped SFC。
- 對齊視覺時以 design token 為準；參考 sibling `../vtaiwan-design-system` 的 token 與預覽。
- CSS source 變更後執行 `vp run build:css`，dev 啟動只建置一次。

## ANTI-PATTERNS

- 不要手改生成的 `public/styles.css`；改 `app.css` 後重新建置。
- 不要在模板或 CSS 新增硬編碼視覺值以取代 token。
- 不要把單頁樣式無條件提升為全站規則。

## 驗證

- 樣式/token 變更執行 `vp run build:css` 與 `vp check`。
- UI 改動在瀏覽器檢視受影響頁面，確認窄版與寬版呈現。
