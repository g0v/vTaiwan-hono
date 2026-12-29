// 依登入身分及會議權限，為固定的 RealtimeKit 會議取得個人入會權杖。
import { Hono } from 'hono'
import { getAuthContext, hasPermission } from '../lib/authorization'
import type { AppEnv } from './types'

const app = new Hono<AppEnv>()

app.post('/', async c => {
  c.header('Cache-Control', 'no-store')
  const context = await getAuthContext(c.env, c.req.raw.headers)
  if (!context) return c.json({ error: 'Unauthorized' }, 401)
  if (!hasPermission(context, 'meeting.join')) return c.json({ error: 'Forbidden' }, 403)

  const { RTK_ACCOUNT_ID: account, RTK_APP_ID: appId, RTK_MEETING_ID: meeting, RTK_API_TOKEN: secret } = c.env
  if (!account || !appId || !meeting || !secret) return c.json({ error: 'Meeting unavailable' }, 503)

  const preset = hasPermission(context, 'meeting.moderate') ? c.env.RTK_HOST_PRESET || 'group_call_host' : c.env.RTK_PARTICIPANT_PRESET || 'group_call_participant'
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${account}/realtime/kit/${appId}/meetings/${meeting}/participants`
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ custom_participant_id: context.user.id, name: context.user.name, preset_name: preset }),
      signal: AbortSignal.timeout(10000),
      // workerd 只接受 manual 或 follow。手動拒絕重導，避免轉送 API 憑證。
      redirect: 'manual',
    })
    if (response.ok) {
      const body = (await response.json()) as { success?: boolean; data?: { token?: unknown } }
      const token = body.data?.token
      if (body.success !== false && typeof token === 'string' && token) return c.json({ token })
    }
    console.error('[RealtimeKit] 無法取得入會權杖', { status: response.status })
  } catch (error) {
    // 不記錄可能含憑證或參與者資料的原始訊息與回應。
    console.error('[RealtimeKit] 入會請求或回應解析失敗', { name: error instanceof Error ? error.name : 'Unknown' })
  }
  return c.json({ error: 'Meeting unavailable' }, 502)
})

export default app
