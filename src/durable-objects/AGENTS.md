# src/durable-objects 指引

## OVERVIEW

Cloudflare Durable Object 負責即時會議逐字稿及 WebSocket 協作狀態。

## WHERE TO LOOK

- `meeting-room.ts`：`MeetingRoom`、訊息協定、D1 持久化、連線附件與廣播。
- `src/lib/capture-list.ts`：由連線附件推導目前錄音者名單。
- `src/tests/meeting-room.test.ts`：DO 的訊息處理與持久化行為。
- `src/tests/capture-list.test.ts`：錄音者名單的去重、排序與登入條件。

## CONVENTIONS

- 一個 DO 實例對應一個會議日期；持久會議資料以 D1 為準。
- 使用 WebSocket Hibernation API；每次訊息處理都應能在休眠後重新取得必要狀態。
- 連線專屬資料放在 WebSocket attachment，透過 `serializeAttachment` 更新。
- 伺服器訊息以 `ServerMessage` union 表達；加入或改動訊息型別時同步處理接收端與廣播端。
- 客戶端身分由 Worker 握手授權後寫入 attachment；訊息 payload 不得成為身分來源。

## ANTI-PATTERNS

- 不要把需要跨休眠保存的會議狀態只放在 DO 記憶體。
- 不要另養與 attachment 重複的連線名單；休眠會使記憶體副本失效。
- `deserializeAttachment()` 回傳副本；更新欄位後必須重新序列化。
- `capture_status` 的使用者身分取自 attachment，不可信任客戶端提供的 userId 或名稱。
- 聚合連線狀態時排除已關閉或正在關閉的 WebSocket。
- 不要只測內部方法；透過可觀察的訊息、資料庫狀態或廣播行為鎖定結果。

## 驗證

- DO 協定、持久化或連線生命週期變更執行 `vp check` 與 `vp test`。
- 同步更新 `src/tests/meeting-room.test.ts` 或相關協定測試；錄音名單邏輯另檢查 `capture-list.test.ts`。
- `src/index.ts` 需匯出 `MeetingRoom`，並與根目錄 `wrangler.jsonc` 的 binding/class 設定一致。
