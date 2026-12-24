// 從議題資料挑選可在首頁顯示的進行中議題。
import type { TopicSummary } from './topic-history'

const inactiveStatuses = new Set(['歷史案件', '研擬草案', '送交院會'])

export function selectActiveTopics(topics: TopicSummary[], limit = 3): TopicSummary[] {
  return topics
    .filter(topic => topic.title !== '網站基本設定' && !inactiveStatuses.has(topic.status))
    .sort((a, b) => new Date(b.last_posted_at || b.created_at).getTime() - new Date(a.last_posted_at || a.created_at).getTime())
    .slice(0, limit)
}
