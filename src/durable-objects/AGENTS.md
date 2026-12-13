# src/durable-objects 指引

## OVERVIEW

管理即時會議逐字稿與 WebSocket 協作狀態的 Durable Object。

## WHERE TO LOOK

- `meeting-room.ts`：`MeetingRoom`、訊息協定、D1 持久化、連線附件與廣播。
- `src/lib/capture-list.ts`：從連線附件推導錄音者名單。
- `src/tests/meeting-room.test.ts`：訊息處理及持久化行為。
- `src/tests/capture-list.test.ts`：錄音者名單條件、排序與去重。

## CONVENTIONS

- 一個 DO 實例對應一個會議日期；D1 是持久會議資料的權威來源。
- 使用 WebSocket Hibernation；每次訊息處理都須能在休眠後重建必要狀態。
- 連線專屬資料放在 WebSocket attachment；修改後呼叫 `serializeAttachment`。
- 伺服器訊息用 `ServerMessage` union 表達；變更型別時同步更新接收與廣播流程。
- Worker 握手完成授權後才將身分寫入 attachment；訊息 payload 不是身分來源。

## ANTI-PATTERNS

- 不要把跨休眠狀態只留在 DO 記憶體，也不要另存與 attachment 重複的連線清單。
- `deserializeAttachment()` 回傳副本；修改後必須重新序列化。
- `capture_status` 的使用者身分來自 attachment，不可信任客戶端傳入的 userId 或名稱。
- 彙整連線狀態時排除已關閉或正在關閉的 WebSocket。
- 不要只測內部方法；斷言訊息、資料庫狀態或廣播等可觀察結果。

## 驗證

- 協定、持久化或生命週期變更執行 `vp check` 與 `vp test`。
- 同步更新 `meeting-room.test.ts` 或相關協定測試；名單邏輯檢查 `capture-list.test.ts`。
- 確認 `src/index.ts` 匯出 `MeetingRoom`，且 `wrangler.jsonc` binding/class 設定一致。
