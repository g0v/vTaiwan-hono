// 驗證歷史議題快照的簡介與簡報資料可安全呈現。
import { describe, expect, it } from 'vite-plus/test'
import aiTopic from '../../public/history/topics/2050.json'
import deliberationTopic from '../../public/history/topics/2071.json'
import droneTopic from '../../public/history/topics/1321.json'
import { getTopicIntroduction } from '../lib/topic-introduction'

describe('歷史議題簡介', () => {
  it('復原無人機議題快照內的 SlideShare 簡報及文字（#174）', () => {
    const introduction = getTopicIntroduction(droneTopic.posts[0])

    expect(introduction.src).toBe('https://www.slideshare.net/slideshow/embed_code/key/wrxJh0Z09G2BDU')
    expect(introduction.info).toContain('無人飛行載具')
    expect(introduction.info).not.toContain('<iframe')
  })

  it.each([
    [aiTopic.posts[0], '生成式人工智慧的出現'],
    [deliberationTopic.posts[0], 'vTaiwan 議題小聚希望'],
  ])('首篇沒有水平線時，仍顯示正文而不顯示中繼資料', (post, summary) => {
    const introduction = getTopicIntroduction(post)

    expect(introduction.info).toContain(summary)
    expect(introduction.info).not.toMatch(/@MarkDai|slogan\s*:|cover\s*:/)
    expect(introduction.src).toBeUndefined()
  })

  it('拒絕非簡報來源，安全轉換 Google Slides 連結並保留指定投影片', () => {
    const raw = 'https://docs.google.com/presentation/d/demo/edit#slide=id.g1'
    const cooked = '<iframe src="https://www.slideshare.net/account"></iframe><iframe src="https://www.slideshare.net.example/slideshow/embed_code/key/test"></iframe>'

    const introduction = getTopicIntroduction({ raw, cooked })

    expect(introduction.src).toBe('https://docs.google.com/presentation/d/demo/embed?start=false&loop=false&delayms=3000&slide=id.g1')
    expect(introduction.info).toBe('')
  })
})
