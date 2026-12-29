// 定義 Worker 綁定與 Hono API 共用的環境型別。
import type { MeetingRoom } from '../../durable-objects/meeting-room'

import type { D1Database, R2Bucket, Ai } from '@cloudflare/workers-types'

export type AppBindings = {
  ASSETS?: {
    fetch: (request: RequestInfo | URL, init?: RequestInit) => Promise<Response>
  }
  MASTODON_TOKEN?: string
  DB: D1Database
  DB_AUTH: D1Database
  DB_CIVIC_TALKS: D1Database
  R2?: R2Bucket
  AI?: Ai
  MEETING_ROOM?: DurableObjectNamespace<MeetingRoom>

  RTK_ACCOUNT_ID?: string
  RTK_APP_ID?: string
  RTK_MEETING_ID?: string
  RTK_API_TOKEN?: string
  RTK_HOST_PRESET?: string
  RTK_PARTICIPANT_PRESET?: string

  JAAS_APP_ID?: string
  JAAS_KEY_ID?: string
  JAAS_PRIVATE_KEY?: string

  // Better Auth
  BETTER_AUTH_SECRET: string
  BETTER_AUTH_URL: string

  // Google OAuth
  GOOGLE_CLIENT_ID: string
  GOOGLE_CLIENT_SECRET: string

  // GitHub OAuth
  GITHUB_CLIENT_ID: string
  GITHUB_CLIENT_SECRET: string
}

export type AppEnv = {
  Bindings: AppBindings
  Variables: {
    secureHeadersNonce: string
  }
}
