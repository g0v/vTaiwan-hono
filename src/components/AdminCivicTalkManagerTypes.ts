// 定義公民討論後台使用的議題、素材、意見、建立紀錄與濫用回報資料。
export type IssueStatus = 'collecting' | 'summarizing' | 'published'
type CreationEventType = 'material' | 'briefing' | 'opinion'
type AbuseReportReason = 'spam' | 'hate_speech' | 'defamation' | 'misinformation' | 'other'
type AbuseReportStatus = 'pending' | 'resolved_false' | 'resolved_abuse'
export type AbuseReportTarget =
  | { type: 'material'; source_name: string | null; source_url: string | null; stance: Material['stance']; content: string; verified_count: number }
  | {
      type: 'briefing'
      consensus: string | null
      disputes: string | null
      positions: string | null
      narrative: string | null
      opinion_prompt: string | null
      version: number
    }
  | { type: 'opinion'; summary: string }

export interface Issue {
  id: number
  title: string
  description: string | null
  status: IssueStatus
  polis_id: string | null
  created_at: string
  material_count: number
  opinion_count: number
  author_name: string | null
}

export interface Material {
  id: number
  source_name: string | null
  source_url: string | null
  stance: 'pro' | 'con' | 'neutral' | 'unknown'
  content: string
  verified_count: number
  created_at: string
  author_name: string | null
}

export interface Opinion {
  id: number
  summary: string
  created_at: string
  author_name: string | null
}

export interface CreationEvent {
  id: number
  type: CreationEventType
  issueId: number
  issueTitle: string
  authorName: string | null
  createdAt: string
  material: { sourceName: string | null; sourceUrl: string | null; stance: Material['stance']; content: string; verifiedCount: number } | null
  briefing: { consensus: string | null; disputes: string | null; positions: string | null; narrative: string | null; opinionPrompt: string | null; version: number } | null
  opinion: { summary: string } | null
}

export interface AbuseReport {
  id: number
  reporter_id: string
  reporter_name: string | null
  reporter_email: string
  reason: AbuseReportReason
  description: string | null
  material_id: number | null
  briefing_id: number | null
  opinion_id: number | null
  review_status: AbuseReportStatus
  created_at: string
  target_issue_id: number | null
  target_author_id: string | null
  target: AbuseReportTarget | null
}
