// 定義視訊斷線恢復的期限與原連線識別資料。
export const recoveryWindowMs = 5 * 60_000

export type MeetingRecovery = {
  readonly sessionId: string
  readonly peerId: string
}

export function isMeetingRecovery(value: unknown): value is MeetingRecovery {
  return (
    typeof value === 'object' &&
    value !== null &&
    'sessionId' in value &&
    typeof value.sessionId === 'string' &&
    value.sessionId.length > 0 &&
    'peerId' in value &&
    typeof value.peerId === 'string' &&
    value.peerId.length > 0
  )
}
