// 驗證歷史議題時間軸擷取的連結文字與實際目的地。
import { describe, expect, it } from 'vite-plus/test'
import hualienTopic from '../../public/history/topics/2118.json'
import { getTopicTimelineLinks } from '../lib/topic-timeline-links'

describe('歷史議題時間軸連結', () => {
  it('保留花蓮議題的完整報告標題，且只把 HackMD 網址作為目的地（#174）', () => {
    const links = hualienTopic.posts.slice(1).flatMap(post => getTopicTimelineLinks(post.raw))

    expect(links).toEqual([
      { href: 'https://pol.is/4fxd6ehrfj' },
      {
        href: 'https://g0v.hackmd.io/mFmGObzZSrqCoDMXr_zCIw?view',
        label: '花蓮救災爭議之後：未來台灣救災程序與資訊流通如何改進？——公民意見徵集” 意見綜整報告(2026/03/15版)',
      },
    ])
  })

  it('依原順序保留裸網址、含括號的網址及查詢參數', () => {
    const raw = '研擬草案 2026-01-01\nhttps://www.youtube.com/watch?v=123\n[**會議** 紀錄](https://example.org/wiki/Note_(2026)?a=1&b=2)'

    expect(getTopicTimelineLinks(raw)).toEqual([{ href: 'https://www.youtube.com/watch?v=123' }, { href: 'https://example.org/wiki/Note_(2026)?a=1&b=2', label: '會議 紀錄' }])
  })

  it('不將相對路徑、非 HTTP(S) 連結或程式碼片段當成外部連結', () => {
    const raw = '歷史案件 2026-01-01\n[站內](/topics) [省略協定](//example.org) [信箱](mailto:help@example.org) `https://example.org`'

    expect(getTopicTimelineLinks(raw)).toEqual([])
  })
})
