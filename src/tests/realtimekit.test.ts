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
  login([])
  expect((await join()).status).toBe(403)
  expect(upstream).not.toHaveBeenCalled()
})

it.each(['group_call_host', 'group_call_participant'])('由伺服器決定身分與 %s 預設權限', async preset => {
  login(preset === 'group_call_host' ? ['meeting.join', 'meeting.moderate'] : ['meeting.join'])
  const upstream = vi.fn().mockResolvedValue(Response.json({ success: true, data: { token: 'participant', id: 'hidden' } }))
  vi.stubGlobal('fetch', upstream)
  const response = await join()
  expect(response.headers.get('cache-control')).toBe('no-store')
  expect(await response.json()).toEqual({ token: 'participant' })
  const [url, options] = upstream.mock.calls[0]
  expect(url).toBe('https://api.cloudflare.com/client/v4/accounts/account/realtime/kit/app/meetings/room/participants')
  expect(options.redirect).toBe('manual')
  expect(options.headers.Authorization).toBe('Bearer private')
  expect(JSON.parse(options.body)).toEqual({ custom_participant_id: 'id', name: 'Terry', preset_name: preset })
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
