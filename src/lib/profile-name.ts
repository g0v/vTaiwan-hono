// 計算個人資料改名冷卻期，並辨識對應 API 回應。
export const NAME_CHANGE_COOLDOWN_CODE = 'NAME_CHANGE_COOLDOWN' as const
export const NAME_CHANGE_COOLDOWN_DAYS = 30
export const NAME_CHANGE_COOLDOWN_MS = NAME_CHANGE_COOLDOWN_DAYS * 24 * 60 * 60 * 1000

/** 回傳仍在冷卻期時的到期 epoch 毫秒；無紀錄、格式無效或已到期皆回 null。 */
export function nameChangeCooldownExpiresAt(nameChangedAt: string | null, now = Date.now()): number | null {
  if (!nameChangedAt) return null

  const changedAt = Date.parse(nameChangedAt)
  if (Number.isNaN(changedAt)) return null

  const expiresAt = changedAt + NAME_CHANGE_COOLDOWN_MS
  return now < expiresAt ? expiresAt : null
}

/** 冷卻期以天為單位向上取整，讓剩餘任一小時也明確顯示仍不可修改。 */
export function nameChangeCooldownRemainingDays(nameChangedAt: string | null, now = Date.now()): number | null {
  const expiresAt = nameChangeCooldownExpiresAt(nameChangedAt, now)
  return expiresAt === null ? null : Math.ceil((expiresAt - now) / (24 * 60 * 60 * 1000))
}

/** Better Auth client 與 Worker 回傳的錯誤格式不同，兩種都辨識。 */
export function isNameChangeCooldownPayload(payload: unknown): boolean {
  if (!payload || typeof payload !== 'object') return false

  const record = payload as { code?: unknown; error?: unknown }
  if (record.code === NAME_CHANGE_COOLDOWN_CODE) return true

  const nested = record.error
  return !!nested && typeof nested === 'object' && (nested as { code?: unknown }).code === NAME_CHANGE_COOLDOWN_CODE
}
