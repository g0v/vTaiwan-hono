// 讀取固定 RealtimeKit 房間的出席狀態、候會權限與最近散會時間。
import { recoveryWindowMs, type MeetingRecovery } from '../../lib/realtimekit-recovery'
import type { AppEnv } from '../api/types'

const meetingTokenTtlMs = 4 * 60 * 60_000

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

class RealtimeKitResponseError extends Error {
  constructor(readonly status: number) {
    super('Unexpected RealtimeKit response')
  }
}

export function logRealtimeKitError(error: unknown) {
  // 不記錄可能含憑證或參與者資料的原始訊息與回應。
  console.error('[RealtimeKit] 無法讀取會議資料或取得入會權杖', error instanceof RealtimeKitResponseError ? { status: error.status } : { name: error instanceof Error ? error.name : 'Unknown' })
}

export function realtimeKitMeeting(env: AppEnv['Bindings']) {
  const { RTK_ACCOUNT_ID: account, RTK_APP_ID: app, RTK_MEETING_ID: configuredMeeting, RTK_API_TOKEN: secret } = env
  if (!account || !app || !configuredMeeting || !secret) return null
  const meeting = configuredMeeting
  const base = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/realtime/kit/${encodeURIComponent(app)}`
  const room = `/meetings/${encodeURIComponent(meeting)}`
  const hostPreset = env.RTK_HOST_PRESET || 'group_call_host'
  const participantPreset = env.RTK_PARTICIPANT_PRESET || 'group_call_participant'
  const signal = AbortSignal.timeout(10000)

  async function request(path: string, body?: object) {
    const response = await fetch(base + path, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${secret}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal,
      // 不跟隨重導，避免轉送 API 憑證。
      redirect: 'manual',
    })
    if (!response.ok) throw new RealtimeKitResponseError(response.status)
    const result: unknown = await response.json()
    if (!record(result) || result.success === false) throw new RealtimeKitResponseError(response.status)
    return result.data
  }

  async function latestSession(status: 'LIVE' | 'ENDED') {
    const query = new URLSearchParams({
      associated_id: meeting,
      status,
      page_no: '1',
      per_page: '1',
      sort_by: 'createdAt',
      sort_order: 'DESC',
    })
    const data = await request(`/sessions?${query}`)
    if (!record(data) || !Array.isArray(data.sessions)) throw new RealtimeKitResponseError(200)
    if (data.sessions.length === 0) return null
    const session: unknown = data.sessions[0]
    if (!record(session) || session.associated_id !== meeting || session.status !== status || typeof session.id !== 'string' || !session.id) {
      throw new RealtimeKitResponseError(200)
    }
    return { id: session.id, endedAt: session.ended_at }
  }

  return {
    async checkAdmission(userId: string, moderator: boolean, recovery?: MeetingRecovery) {
      if (moderator && !recovery) return 'allowed'
      const session = await latestSession('LIVE')
      if (!session || (recovery && session.id !== recovery.sessionId)) return recovery ? 'expired' : 'hostRequired'

      let hasHost = false
      let canRecover = !recovery
      const expectedPreset = moderator ? hostPreset : participantPreset
      const pageSize = 50
      for (let page = 1; ; page++) {
        const query = new URLSearchParams({ page_no: String(page), per_page: String(pageSize), sort_by: 'joinedAt', sort_order: 'DESC', view: 'raw' })
        const data = await request(`/sessions/${encodeURIComponent(session.id)}/participants?${query}`)
        if (!record(data) || !Array.isArray(data.participants)) throw new RealtimeKitResponseError(200)
        for (const participant of data.participants) {
          if (!record(participant) || typeof participant.joined_at !== 'string') continue
          const joinedAt = Date.parse(participant.joined_at)
          const now = Date.now()
          if (!Number.isFinite(joinedAt) || joinedAt > now) continue
          const active = participant.left_at === null || participant.left_at === undefined
          if (active && participant.preset_name === hostPreset) hasHost = true
          // raw 的 id 對應該次連線的 peerId，不能以同帳號的另一筆出席紀錄替代。
          if (recovery && participant.id === recovery.peerId && participant.custom_participant_id === userId && participant.preset_name === expectedPreset) {
            const leftAt = typeof participant.left_at === 'string' ? Date.parse(participant.left_at) : NaN
            canRecover = active || (leftAt >= joinedAt && leftAt <= now && now - leftAt < recoveryWindowMs)
          }
        }
        if (canRecover && (moderator || hasHost)) return 'allowed'
        if (data.participants.length < pageSize) return canRecover ? 'hostRequired' : 'expired'
      }
    },
    async participantPresetIsSafe() {
      if (hostPreset === participantPreset) return false
      const presets = await request(`/presets?${new URLSearchParams({ search: participantPreset })}`)
      if (!Array.isArray(presets)) throw new RealtimeKitResponseError(200)
      const match: unknown = presets.find((preset: unknown) => record(preset) && preset.name === participantPreset)
      if (!record(match) || typeof match.id !== 'string' || !match.id) return false
      const preset = await request(`/presets/${encodeURIComponent(match.id)}`)
      return (
        record(preset) &&
        preset.name === participantPreset &&
        record(preset.permissions) &&
        preset.permissions.waiting_room_type === 'ON_PRIVILEGED_USER_ENTRY' &&
        preset.permissions.accept_waiting_requests === false
      )
    },
    async issueToken({ id, name, moderator }: { readonly id: string; readonly name: string; readonly moderator: boolean }) {
      const data = await request(`${room}/participants`, {
        custom_participant_id: id,
        name,
        preset_name: moderator ? hostPreset : participantPreset,
        token: { expires_on: new Date(Date.now() + meetingTokenTtlMs).toISOString() },
      })
      if (!record(data) || typeof data.token !== 'string' || !data.token) throw new RealtimeKitResponseError(200)
      return data.token
    },
    async lastEndedAt() {
      const session = await latestSession('ENDED')
      if (!session) return null
      const endedAt = typeof session.endedAt === 'string' ? Date.parse(session.endedAt) : NaN
      if (!Number.isFinite(endedAt)) throw new RealtimeKitResponseError(200)
      return endedAt
    },
  }
}
