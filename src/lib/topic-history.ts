// 提供瀏覽器讀取站內歷史議題索引及詳情。
export interface TopicSummary {
  readonly id: number
  readonly title: string
  readonly routeName: string | null
  readonly status: string
  readonly slogan: string
  readonly owner: string
  readonly cover: string
  readonly tags: readonly string[]
  readonly views: number
  readonly posts_count: number
  readonly participant_count: number
  readonly last_posted_at: string | null
  readonly created_at: string
}

export interface TopicPost {
  readonly raw: string
  readonly cooked: string
}

interface TopicDetail {
  readonly id: number
  readonly posts: readonly TopicPost[]
}

const inFlightRequests = new Map<string, Promise<unknown>>()

function getJson<T>(path: string): Promise<T> {
  const inFlightRequest = inFlightRequests.get(path)
  if (inFlightRequest) return inFlightRequest as Promise<T>

  const promise = fetch(path, { headers: { Accept: 'application/json' } })
    .then(response => {
      if (!response.ok) throw new Error(`Topic history request failed: ${response.status}`)
      return response.json() as Promise<T>
    })
    .finally(() => inFlightRequests.delete(path))
  inFlightRequests.set(path, promise)
  return promise
}

export function getTopicSummaries(): Promise<TopicSummary[]> {
  return getJson('/history/topics.json')
}

export function getTopicDetail(id: number): Promise<TopicDetail> {
  return getJson(`/history/topics/${id}.json`)
}
