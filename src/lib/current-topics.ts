// 讀取獨立的當前議題索引，僅接受 Civic Talk 官方公開嵌入網址。
export const CIVIC_TALK_EMBED_SOURCE = 'https://civic.vtaiwan.tw/embed/issues/'
const CURRENT_TOPICS_PATH = '/current-topics.json'
const statuses = ['即將開始', '意見徵集', '研擬草案', '送交院會'] as const
const embedParams: Record<string, readonly string[]> = {
  view: ['briefing', 'synthesis', 'opinions'],
  language: ['zh-TW', 'en', 'ja', 'de', 'fr'],
  theme: ['light', 'dark'],
}

export interface CurrentTopic {
  readonly routeName: string
  readonly title: string
  readonly description: string
  readonly status: (typeof statuses)[number]
  readonly cover: string
  readonly embedUrl: string
  readonly fullUrl: string
}

function parseEmbedUrl(value: unknown): { id: string; url: string } | undefined {
  if (typeof value !== 'string') return
  const url = URL.parse(value)
  if (!url || url.origin !== 'https://civic.vtaiwan.tw' || url.username || url.password || url.hash) return
  const id = /^\/embed\/issues\/([1-9]\d*)$/.exec(url.pathname)?.[1]
  if (!id || !Number.isSafeInteger(Number(id))) return
  const seen = new Set<string>()
  for (const [name, option] of url.searchParams) {
    if (seen.has(name) || !Object.hasOwn(embedParams, name) || !embedParams[name]?.includes(option)) return
    seen.add(name)
  }
  return { id, url: url.href }
}

function safeCover(value: unknown): string {
  if (typeof value !== 'string' || !value) return ''
  // 本站的絕對資產路徑或 HTTPS 圖片；拒絕 protocol-relative 與非 HTTPS。
  if (value.startsWith('/')) {
    const base = 'https://current-topic-assets.invalid'
    const url = URL.parse(value, base)
    return url?.origin === base && !url.username && !url.password && !url.pathname.startsWith('//') ? url.pathname + url.search : ''
  }
  const url = URL.parse(value)
  return url?.protocol === 'https:' && !url.username && !url.password ? url.href : ''
}

export function parseCurrentTopics(input: unknown): CurrentTopic[] {
  if (!Array.isArray(input)) throw new Error('Invalid current topics index')
  const result: CurrentTopic[] = []
  const seen = new Set<string>()
  for (const item of input) {
    if (!item || typeof item !== 'object' || typeof item.title !== 'string' || !item.title.trim() || typeof item.description !== 'string' || !statuses.includes(item.status)) continue
    const embed = parseEmbedUrl(item.embedUrl)
    if (!embed || seen.has(embed.id)) continue
    seen.add(embed.id)
    result.push({
      routeName: `civic-${embed.id}`,
      title: item.title.trim(),
      description: item.description,
      status: item.status,
      cover: safeCover(item.cover),
      embedUrl: embed.url,
      fullUrl: `https://civic.vtaiwan.tw/issues/${embed.id}`,
    })
  }
  return result
}

export function isCurrentTopicRoute(routeName: string): boolean {
  return /^civic-[1-9]\d*$/.test(routeName)
}

let inFlight: Promise<CurrentTopic[]> | undefined

export function getCurrentTopics(): Promise<CurrentTopic[]> {
  if (!inFlight) {
    inFlight = fetch(CURRENT_TOPICS_PATH, { headers: { Accept: 'application/json' } })
      .then(response => {
        if (!response.ok) throw new Error(`Current topics request failed: ${response.status}`)
        return response.json()
      })
      .then(parseCurrentTopics)
      .finally(() => {
        inFlight = undefined
      })
  }
  return inFlight
}
