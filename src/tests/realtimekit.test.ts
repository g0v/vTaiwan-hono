// 驗證入會權杖只能依登入者的權限取得，且不洩露上游回應。
import { afterEach, expect, it, vi } from 'vite-plus/test'
import app from '../server/api/realtimekit'
import { getAuthContext, type AuthContext } from '../server/lib/authorization'

vi.mock('../server/lib/authorization', async importOriginal => ({
  ...(await importOriginal<typeof import('../server/lib/authorization')>()),
  getAuthContext: vi.fn(),
}))

const env = { RTK_ACCOUNT_ID: 'account', RTK_APP_ID: 'app', RTK_MEETING_ID: 'room', RTK_API_TOKEN: 'private' }
const join = () => app.request('/', { method: 'POST', body: JSON.stringify({ preset_name: 'group_call_host', name: 'spoofed', room: 'other' }) }, env)
const status = () => app.request('/status', {}, env)
const joinedAt = '2026-12-30T09:00:00Z'
const host = { preset_name: 'group_call_host', joined_at: joinedAt, left_at: null }
const attendee = { preset_name: 'group_call_participant', joined_at: joinedAt }
const liveSession = { id: 'session', associated_id: 'room', status: 'LIVE' }

type UpstreamMeeting = {
  readonly sessions?: readonly (typeof liveSession)[]
  readonly participants?: readonly {
    readonly preset_name: string
    readonly joined_at?: string
    readonly left_at?: string | null
    readonly id?: string
    readonly custom_participant_id?: string
  }[]
  readonly waitingRoom?: string
}

function upstreamMeeting({ sessions = [liveSession], participants = [host, attendee], waitingRoom = 'ON_PRIVILEGED_USER_ENTRY' }: UpstreamMeeting = {}) {
  const upstream = vi.fn(async (input: string, options: RequestInit) => {
    const url = new URL(input)
    if (url.pathname.endsWith('/sessions')) return Response.json({ success: true, data: { sessions } })
    if (url.pathname.endsWith('/sessions/session/participants')) return Response.json({ success: true, data: { participants } })
    if (url.pathname.endsWith('/presets')) return Response.json({ success: true, data: [{ id: 'preset', name: 'group_call_participant' }] })
    if (url.pathname.endsWith('/presets/preset')) {
      return Response.json({ success: true, data: { name: 'group_call_participant', permissions: { waiting_room_type: waitingRoom, accept_waiting_requests: false } } })
    }
    if (url.pathname.endsWith('/meetings/room/participants') && options.method === 'POST') {
      return Response.json({ success: true, data: { token: 'participant', id: 'hidden' } })
    }
    throw new Error(`Unexpected RealtimeKit request: ${url.pathname}`)
  })
  vi.stubGlobal('fetch', upstream)
  return upstream
}

function login(permissions: AuthContext['permissions']) {
  vi.mocked(getAuthContext).mockResolvedValue({
    user: { id: 'id', name: 'Terry', email: 'private@example.org', image: null },
    role: 'user',
    banned: false,
    permissions,
    fresh: false,
    stepUpExpiresAt: null,
    nameChangeCooldownDays: null,
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('未登入或沒有入會權限時不呼叫 Cloudflare', async () => {
  const upstream = vi.fn()
  vi.stubGlobal('fetch', upstream)
  vi.mocked(getAuthContext).mockResolvedValue(null)
  expect((await join()).status).toBe(401)
  expect((await status()).status).toBe(401)
  login([])
  expect((await join()).status).toBe(403)
  expect((await status()).status).toBe(403)
  expect(upstream).not.toHaveBeenCalled()
})

it.each(['group_call_host', 'group_call_participant'])('由伺服器決定身分與 %s 預設權限', async preset => {
  login(preset === 'group_call_host' ? ['meeting.join', 'meeting.moderate'] : ['meeting.join'])
  const upstream = upstreamMeeting({ sessions: preset === 'group_call_host' ? [] : [liveSession] })
  const requestedAt = Date.now()
  const response = await join()
  expect(response.headers.get('cache-control')).toBe('no-store')
  expect(await response.json()).toEqual({ token: 'participant' })
  const [url, options] = upstream.mock.calls.find(([, options]) => options.method === 'POST') ?? []
  expect(url).toBe('https://api.cloudflare.com/client/v4/accounts/account/realtime/kit/app/meetings/room/participants')
  if (!options) throw new Error('Missing participant request')
  expect(options.redirect).toBe('manual')
  expect(new Headers(options.headers).get('Authorization')).toBe('Bearer private')
  if (typeof options.body !== 'string') throw new Error('Missing JSON participant body')
  const body = JSON.parse(options.body)
  expect(body).toMatchObject({ custom_participant_id: 'id', name: 'Terry', preset_name: preset })
  const expiresAt = Date.parse(body.token.expires_on)
  expect(expiresAt).toBeGreaterThanOrEqual(requestedAt + 30 * 60_000)
  expect(expiresAt).toBeLessThanOrEqual(Date.now() + 30 * 60_000)
  if (preset === 'group_call_host') expect(upstream).toHaveBeenCalledOnce()
})

it.each([
  { label: '原帳號與連線在五分鐘內離場', userId: 'id', sessionId: 'session', leftAt: '2026-12-30T09:09:59Z', expected: 200 },
  { label: '連線屬於另一帳號', userId: 'other', sessionId: 'session', leftAt: '2026-12-30T09:09:59Z', expected: 410 },
  { label: '原場次已變更', userId: 'id', sessionId: 'old', leftAt: '2026-12-30T09:09:59Z', expected: 410 },
  { label: '原連線已離場滿五分鐘', userId: 'id', sessionId: 'session', leftAt: '2026-12-30T09:05:00Z', expected: 410 },
])('重新簽發：$label 時回傳 $expected', async ({ userId, sessionId, leftAt, expected }) => {
  const now = Date.parse('2026-12-30T09:10:00Z')
  vi.spyOn(Date, 'now').mockReturnValue(now)
  login(['meeting.join'])
  const upstream = upstreamMeeting({ participants: [host, { ...attendee, id: 'peer', custom_participant_id: userId, left_at: leftAt }] })

  const response = await app.request('/', { method: 'POST', body: JSON.stringify({ recovery: { sessionId, peerId: 'peer' } }) }, env)
  expect(response.status).toBe(expected)
  const issue = upstream.mock.calls.find(([, options]) => options.method === 'POST')
  if (expected === 200) {
    expect(await response.json()).toEqual({ token: 'participant' })
    const body = issue?.[1].body
    if (typeof body !== 'string') throw new Error('Missing recovery participant body')
    expect(JSON.parse(body).token.expires_on).toBe(new Date(now + 30 * 60_000).toISOString())
  } else {
    expect(issue).toBeUndefined()
  }
})

it.each([
  { label: '還沒開場', sessions: [], participants: [] },
  { label: '管理員已離開但其他人仍在場', sessions: [liveSession], participants: [{ ...host, left_at: '2026-12-30T09:05:00Z' }, attendee] },
  { label: '管理員尚未入房', sessions: [liveSession], participants: [{ preset_name: 'group_call_host' }, attendee] },
])('$label 時拒絕一般成員，不產生權杖', async ({ sessions, participants }) => {
  login(['meeting.join'])
  const upstream = upstreamMeeting({ sessions, participants })
  const response = await join()
  expect(response.status).toBe(409)
  expect(await response.json()).toEqual({ error: 'Host required' })
  expect(upstream.mock.calls.some(([, options]) => options.method === 'POST')).toBe(false)
})

it('找到已離場的管理員後，仍接受同一場會議中重新入房的管理員', async () => {
  login(['meeting.join'])
  upstreamMeeting({ participants: [{ ...host, left_at: joinedAt }, attendee, host] })
  expect((await join()).status).toBe(200)
})

it('一般成員重試時重新檢查主持人和候會設定，兩者符合才簽發權杖', async () => {
  login(['meeting.join'])
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const emptyRoom = upstreamMeeting({ sessions: [] })
  expect((await join()).status).toBe(409)
  expect(emptyRoom.mock.calls.some(([, options]) => options.method === 'POST')).toBe(false)

  const unsafeRoom = upstreamMeeting({ waitingRoom: 'SKIP' })
  expect((await join()).status).toBe(503)
  expect(unsafeRoom.mock.calls.some(([, options]) => options.method === 'POST')).toBe(false)

  upstreamMeeting()
  const response = await join()
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ token: 'participant' })
})

it('散會狀態只公開指定房間最近一次散會時間', async () => {
  login(['meeting.join'])
  const endedAt = '2026-12-30T09:05:00Z'
  const upstream = vi.fn(async (input: string) => {
    const url = new URL(input)
    if (url.searchParams.get('status') !== 'ENDED' || url.searchParams.get('associated_id') !== 'room') return new Response(null, { status: 400 })
    return Response.json({ data: { sessions: [{ ...liveSession, status: 'ENDED', ended_at: endedAt }] } })
  })
  vi.stubGlobal('fetch', upstream)
  const response = await status()
  expect(response.headers.get('cache-control')).toBe('no-store')
  expect(await response.json()).toEqual({ checkedAt: expect.any(Number), lastEndedAt: Date.parse(endedAt) })
})

it('缺少設定或上游失敗時不回傳內部錯誤', async () => {
  login(['meeting.join'])
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('private', { status: 403 })))
  expect((await app.request('/', { method: 'POST' }, {})).status).toBe(503)
  const response = await join()
  expect(response.status).toBe(502)
  expect(await response.text()).not.toContain('private')
  expect(log).toHaveBeenCalledWith(expect.any(String), { status: 403 })
  expect(JSON.stringify(log.mock.calls)).not.toContain('private')
})

it('上游重導時不轉送憑證，也不接受重導回應中的權杖', async () => {
  login(['meeting.join'])
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const upstream = vi.fn().mockResolvedValue(Response.json({ data: { token: 'unexpected' } }, { status: 307, headers: { Location: 'https://example.org/' } }))
  vi.stubGlobal('fetch', upstream)
  const response = await join()
  expect(response.status).toBe(502)
  expect(upstream).toHaveBeenCalledOnce()
  expect(await response.text()).not.toContain('unexpected')
})
