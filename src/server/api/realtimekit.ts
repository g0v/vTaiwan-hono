// 依登入身分及會議權限，為固定的 RealtimeKit 會議取得個人入會權杖。
import { Hono } from 'hono'
import { getAuthContext, hasPermission } from '../lib/authorization'
import { logRealtimeKitError, realtimeKitMeeting } from '../lib/realtimekit-meeting'
import type { AppEnv } from './types'

const app = new Hono<AppEnv>()

app.post('/', async c => {
  c.header('Cache-Control', 'no-store')
  const context = await getAuthContext(c.env, c.req.raw.headers)
  if (!context) return c.json({ error: 'Unauthorized' }, 401)
  if (!hasPermission(context, 'meeting.join')) return c.json({ error: 'Forbidden' }, 403)

  const meeting = realtimeKitMeeting(c.env)
  if (!meeting) return c.json({ error: 'Meeting unavailable' }, 503)
  const moderator = hasPermission(context, 'meeting.moderate')
  try {
    if (!moderator) {
      if (!(await meeting.hasHost())) return c.json({ error: 'Host required' }, 409)
      // 平台在實際進房時再次把關，也涵蓋簽發後才離房及舊權杖重用。
      if (!(await meeting.participantPresetIsSafe())) {
        console.error('[RealtimeKit] 參與者 preset 未要求主持人在場')
        return c.json({ error: 'Meeting unavailable' }, 503)
      }
    }
    return c.json({ token: await meeting.issueToken({ id: context.user.id, name: context.user.name, moderator }) })
  } catch (error) {
    logRealtimeKitError(error)
    return c.json({ error: 'Meeting unavailable' }, 502)
  }
})

app.get('/status', async c => {
  const checkedAt = Date.now()
  c.header('Cache-Control', 'no-store')
  const context = await getAuthContext(c.env, c.req.raw.headers)
  if (!context) return c.json({ error: 'Unauthorized' }, 401)
  if (!hasPermission(context, 'meeting.join')) return c.json({ error: 'Forbidden' }, 403)
  const meeting = realtimeKitMeeting(c.env)
  if (!meeting) return c.json({ error: 'Meeting unavailable' }, 503)
  try {
    return c.json({ checkedAt, lastEndedAt: await meeting.lastEndedAt() })
  } catch (error) {
    logRealtimeKitError(error)
    return c.json({ error: 'Meeting unavailable' }, 502)
  }
})

export default app
