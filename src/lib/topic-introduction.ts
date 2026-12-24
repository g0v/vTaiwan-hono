// 從歷史議題首篇擷取已清理的簡介及可嵌入的簡報網址。
import { DomUtils, parseDocument } from 'htmlparser2'
import { sanitizeUntrustedHtml } from './html-sanitizer'
import type { TopicPost } from './topic-history'

export const SLIDESHARE_EMBED_SOURCE = 'https://www.slideshare.net/slideshow/embed_code/key/'

const googlePresentationPath = /^\/presentation\/d\/(?:e\/)?[a-z\d_-]+(?=\/|$)/i

function googleSlidesEmbed(href: string): string | undefined {
  const url = URL.parse(href)
  if (url?.origin !== 'https://docs.google.com') return undefined

  const [presentationPath] = url.pathname.match(googlePresentationPath) ?? []
  if (!presentationPath) return undefined

  const embed = new URL(`${presentationPath}/embed`, url.origin)
  embed.searchParams.set('start', 'false')
  embed.searchParams.set('loop', 'false')
  embed.searchParams.set('delayms', '3000')
  const slide = url.searchParams.get('slide') ?? new URLSearchParams(url.hash.slice(1)).get('slide')
  if (slide) embed.searchParams.set('slide', slide)
  return embed.href
}

export function getTopicIntroduction({ cooked, raw }: TopicPost) {
  const { children } = parseDocument(cooked)
  const separator = children.findIndex(node => node.type === 'tag' && node.name === 'hr')
  // 部分首篇未將中繼資料與正文渲染成水平線分隔。
  const boundary =
    separator >= 0
      ? separator
      : children.findIndex(node => {
          const text = DomUtils.textContent(node)
          return /^\s*slogan\s*:/im.test(text) && /^\s*cover\s*:/im.test(text)
        })
  const html = sanitizeUntrustedHtml(DomUtils.getOuterHTML(children.slice(boundary + 1))).trim()
  const info = DomUtils.textContent(parseDocument(html)).trim() || /<img\b/.test(html) ? html : ''

  for (const iframe of DomUtils.getElementsByTagName('iframe', children)) {
    const src = URL.parse(iframe.attribs.src ?? '')
    if (!src || src.username || src.password) continue
    if (src.href.startsWith(SLIDESHARE_EMBED_SOURCE) && /^[a-z\d]+$/i.test(src.href.slice(SLIDESHARE_EMBED_SOURCE.length))) {
      return { info, src: src.href, sandbox: 'allow-scripts allow-same-origin allow-presentation' }
    }
    const google = googleSlidesEmbed(src.href)
    if (google) return { info, src: google }
  }

  const googleLinks = DomUtils.getElementsByTagName('a', children).map(anchor => anchor.attribs.href)
  googleLinks.push(...(raw.match(/https:\/\/docs\.google\.com\/presentation\/d\/[^\s<>"\])]+/gi) ?? []))
  return { info, src: googleLinks.map(googleSlidesEmbed).find(Boolean) }
}
