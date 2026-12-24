// 從歷史議題時間軸的原始 Markdown 擷取外部連結。
import { Parser } from 'htmlparser2'
import { marked } from 'marked'

export interface TopicTimelineLink {
  readonly href: string
  readonly label?: string
}

export function getTopicTimelineLinks(raw: string): TopicTimelineLink[] {
  const links: TopicTimelineLink[] = []
  let href = ''
  let label = ''

  // 使用原始貼文，避免把 Discourse 預覽卡片附帶或改寫的網址當成原始連結。
  const parser = new Parser({
    onopentag(name, attributes) {
      if (name !== 'a') return
      const target = attributes.href
      href = target && /^https?:\/\//i.test(target) && URL.canParse(target) ? target : ''
      label = ''
    },
    ontext(text) {
      if (href) label += text
    },
    onclosetag(name) {
      if (name !== 'a' || !href) return
      const text = label.trim()
      links.push(text && new URL(href).href !== URL.parse(text)?.href ? { href, label: text } : { href })
      href = ''
    },
  })
  parser.end(marked.parse(raw, { async: false, gfm: true }))
  return links
}
