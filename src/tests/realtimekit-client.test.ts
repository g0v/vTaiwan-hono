// 驗證 RealtimeKit 畫面掛載、斷線重連與離會清理。
import { EventEmitter } from 'node:events'
import { afterEach, expect, it, vi } from 'vite-plus/test'
import { realtimeKitProvider } from '../client/realtimekit'
import JitsiView from '../views/JitsiView.vue'

const init = vi.hoisted(() => vi.fn())
vi.mock('@cloudflare/realtimekit', () => ({ default: { init } }))
vi.mock('@cloudflare/realtimekit-ui/dist/esm/realtimekit-ui.js', () => ({ setNonce: vi.fn() }))

function setup() {
  const hands: Record<string, { raised: boolean } | null> = {}
  const changes = new EventEmitter()
  const store = {
    getAll: () => hands,
    subscribe: changes.on.bind(changes),
    unsubscribe: changes.off.bind(changes),
  }
  const setHand = (id: string, raised: boolean) => {
    hands[id] = raised ? { raised } : null
    changes.emit('*', { [id]: hands[id] })
  }
  const meeting = {
    self: Object.assign(new EventEmitter(), { id: 'self', peerId: 'peer', roomJoined: true }),
    meta: { sessionId: 'session' },
    leave: vi.fn().mockResolvedValue(undefined),
    stores: { create: vi.fn().mockResolvedValue(undefined), stores: new Map([['handRaise', store]]) },
  }
  const config = {
    root: {
      'rtk-screenshare-view': { children: ['rtk-name-tag'] },
      'rtk-controlbar': { children: ['rtk-screen-share-toggle'] },
      'div#controlbar-left': ['rtk-mic-toggle'],
      'div#controlbar-mobile': ['rtk-mic-toggle'],
      'rtk-participant-tile': { children: ['rtk-name-tag'] },
    },
  }
  const element = {
    config,
    componentOnReady: vi.fn().mockImplementation(async () => {
      element.config = config
    }),
    remove: vi.fn(),
  }
  const container = Object.assign(new EventTarget(), { replaceChildren: vi.fn() })
  const page = new EventTarget()
  vi.stubGlobal('window', page)
  vi.stubGlobal('document', { querySelector: () => null, createElement: () => element })
  const registry = new Map()
  vi.stubGlobal('HTMLElement', class {})
  vi.stubGlobal('customElements', { whenDefined: () => Promise.resolve(), get: registry.get.bind(registry), define: registry.set.bind(registry) })
  const controller = new AbortController()
  const onLeft = vi.fn()
  init.mockResolvedValue(meeting)
  const connect = (sound?: Parameters<typeof realtimeKitProvider.connect>[4]) => realtimeKitProvider.connect(container as unknown as HTMLElement, 'token', controller.signal, onLeft, sound)
  return { meeting, element, container, page, controller, onLeft, connect, setHand }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it('保留 preset 的分享控制項，讓窄版型也呈現原生分享預覽', async () => {
  const { connect, element } = setup()
  await connect()

  expect(element.config.root['rtk-screenshare-view']).toEqual({ children: ['rtk-name-tag'], props: { size: 'lg' } })
  expect(element.config.root['rtk-controlbar']).toEqual({ children: ['rtk-screen-share-toggle'] })
})

it('原生舉手出現在兩種控制列與參與者畫面，不取代 preset 既有項目', async () => {
  const { connect, element, meeting } = setup()
  await connect()

  const toggle = ['rtk-hand-raise-toggle', { meeting }]
  expect(element.config.root['div#controlbar-left']).toEqual(['rtk-mic-toggle', toggle])
  expect(element.config.root['div#controlbar-mobile']).toEqual(['rtk-mic-toggle', toggle])
  expect(element.config.root['rtk-participant-tile'].children).toEqual(['rtk-name-tag', ['rtk-raised-hand', { meeting, raised: false }]])
})

it('房內其他人新舉手才播放，初始快照、自己、重複更新和離會後皆不播放', async () => {
  const { connect, meeting, setHand } = setup()
  const audio = { play: vi.fn() }
  setHand('already-raised', true)
  meeting.self.roomJoined = false
  await connect(audio)

  setHand('while-waiting', true)
  meeting.self.roomJoined = true
  setHand('already-raised', true)
  setHand('while-waiting', true)
  setHand('self', true)
  expect(audio.play).not.toHaveBeenCalled()

  setHand('remote', true)
  setHand('remote', true)
  setHand('remote', false)
  expect(audio.play).toHaveBeenCalledOnce()
  setHand('remote', true)
  expect(audio.play).toHaveBeenCalledTimes(2)

  meeting.self.emit('roomLeft', { state: 'left' })
  setHand('after-leave', true)
  expect(audio.play).toHaveBeenCalledTimes(2)
})

it.each([200, 410])('自動重入回應 %i：成功保留提示音，遭拒或離會時才釋放', async status => {
  const { meeting, container, setHand } = setup()
  const chime = vi.fn()
  let closed = false
  const audio = {
    play() {
      if (!closed) chime()
    },
    close: vi.fn(() => {
      closed = true
    }),
  }
  const fetchToken = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ token: 'first' }))
    .mockResolvedValueOnce(Response.json({ token: 'recovery' }, { status }))
  vi.stubGlobal('fetch', fetchToken)
  const methods = JitsiView.methods
  if (!methods?.joinMeeting || !methods.confirmLeaveMeeting) throw new Error('Missing meeting controls')
  const context = {
    ...methods,
    joinMeeting: methods.joinMeeting,
    confirmLeaveMeeting: methods.confirmLeaveMeeting,
    $refs: { jitsiContainer: container },
    videoProvider: { ...realtimeKitProvider, prepareAudio: vi.fn().mockReturnValueOnce(audio) },
    canUseMeetingFeatures: true,
    hasJoined: false,
    joinController: null,
    armBackGuard: vi.fn(),
    disarmBackGuard: vi.fn(),
  }

  await context.joinMeeting()
  meeting.self.emit('roomJoined', { reconnected: false })
  setHand('first-remote', true)
  expect(chime).toHaveBeenCalledOnce()
  meeting.self.emit('roomLeft', { state: 'failed' })
  setHand('while-recovering', true)
  expect(chime).toHaveBeenCalledOnce()

  if (status === 200) {
    await vi.waitFor(() => expect(context.hasJoined).toBe(true))
    meeting.self.emit('roomJoined', { reconnected: false })
    setHand('second-remote', true)
    expect(chime).toHaveBeenCalledTimes(2)
    expect(audio.close).not.toHaveBeenCalled()
    context.confirmLeaveMeeting()
  } else {
    await vi.waitFor(() => expect(fetchToken).toHaveBeenCalledTimes(2))
    await vi.waitFor(() => expect(context.joinController).toBeNull())
    expect(context.hasJoined).toBe(false)
  }
  expect(audio.close).toHaveBeenCalledOnce()
})

it('只攔截聊天室的組字 Enter，保留輸入法預設動作且離會後不再攔截', async () => {
  const { container, connect } = setup()
  class ChatInput extends EventTarget {}
  class Host extends EventTarget {
    constructor(readonly localName: string) {
      super()
    }
  }
  vi.stubGlobal('HTMLTextAreaElement', ChatInput)
  vi.stubGlobal('HTMLElement', Host)
  const close = await connect()

  function press({ key = 'Enter', isComposing = false, keyCode = 13, shiftKey = false, host = 'rtk-chat-composer-view' } = {}) {
    const event = Object.assign(new Event('keydown', { cancelable: true }), { key, isComposing, keyCode, shiftKey })
    vi.spyOn(event, 'composedPath').mockReturnValue([new ChatInput(), new Host(host), container])
    const stop = vi.spyOn(event, 'stopPropagation')
    container.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
    return stop.mock.calls.length > 0
  }

  expect(press({ isComposing: true })).toBe(true)
  expect(press({ keyCode: 229 })).toBe(true)
  expect(press()).toBe(false)
  expect(press({ shiftKey: true })).toBe(false)
  expect(press({ key: 'Escape', isComposing: true })).toBe(false)
  expect(press({ isComposing: true, host: 'rtk-poll-form' })).toBe(false)
  close()
  expect(press({ isComposing: true })).toBe(false)
})

it('無法初始化舉手同步儲存時仍保留會議和分享預覽', async () => {
  const { connect, element, meeting, onLeft } = setup()
  meeting.stores.create.mockRejectedValueOnce(new Error('Store timed out'))

  await connect()

  expect(element.config.root['div#controlbar-left']).toEqual(['rtk-mic-toggle'])
  expect(element.config.root['rtk-screenshare-view']).toEqual({ children: ['rtk-name-tag'], props: { size: 'lg' } })
  expect(element.remove).not.toHaveBeenCalled()
  expect(onLeft).not.toHaveBeenCalled()
})

it('本機分享才收到一次帶 CSP nonce 的預覽樣式', async () => {
  const { connect, container, element } = setup()
  class ShareTile extends EventTarget {
    localName = 'rtk-screenshare-view'
    dataset = {}
    classList = { contains: (name: string) => name === 'isSelf' && this.local }
    styles: { nonce?: string; dataset: object; textContent?: string }[] = []
    shadowRoot = {
      querySelector: () => this.styles[0] ?? null,
      append: (style: (typeof this.styles)[number]) => this.styles.push(style),
    }
    constructor(private readonly local: boolean) {
      super()
    }
  }
  vi.stubGlobal('HTMLElement', ShareTile)
  vi.stubGlobal('document', {
    querySelector: () => ({ nonce: 'preview-csp-nonce' }),
    createElement: (tag: string) => (tag === 'style' ? { dataset: {} } : element),
  })
  const local = new ShareTile(true)
  const remote = new ShareTile(false)
  const close = await connect()
  for (const tile of [remote, local, local]) {
    const event = new Event('screensharePlay')
    vi.spyOn(event, 'composedPath').mockReturnValue([tile, container])
    container.dispatchEvent(event)
  }
  close()
  expect(remote.styles).toEqual([])
  expect(local.styles).toEqual([expect.objectContaining({ nonce: 'preview-csp-nonce', textContent: expect.stringContaining('#video-container.expand') })])
})

it('使用靜音及關閉攝影機的預設值，短暫斷線保留畫面，掛斷時僅清理一次', async () => {
  const { meeting, element, container, onLeft, connect } = setup()
  const close = await connect()
  expect(init).toHaveBeenCalledWith({ authToken: 'token', defaults: { audio: false, video: false } })
  expect(container.replaceChildren).toHaveBeenCalledWith(expect.objectContaining({ meeting, mode: 'fill', showSetupScreen: false }))
  meeting.self.emit('roomLeft', { state: 'disconnected' })
  expect(element.remove).not.toHaveBeenCalled()
  meeting.self.emit('roomLeft', { state: 'left' })
  close()
  expect(element.remove).toHaveBeenCalledOnce()
  expect(onLeft).toHaveBeenCalledOnce()
  expect(meeting.leave).not.toHaveBeenCalled()
  expect(meeting.self.listenerCount('roomLeft')).toBe(0)
})

it('直接關閉會議頁會觸發 SDK 離會，與手動清理重疊時只觸發一次', async () => {
  const { connect, page, element, meeting } = setup()
  const close = await connect()

  page.dispatchEvent(new Event('pagehide'))
  expect(meeting.leave).toHaveBeenCalledOnce()
  close()

  expect(meeting.leave).toHaveBeenCalledOnce()
  expect(element.remove).toHaveBeenCalledOnce()
  expect(meeting.self.listenerCount('roomLeft')).toBe(0)
})

it('會議頁從上一頁快取返回時重設成可重新加入的狀態', async () => {
  const { connect, page, onLeft, meeting } = setup()
  await connect()

  page.dispatchEvent(Object.assign(new Event('pagehide'), { persisted: true }))

  expect(meeting.leave).toHaveBeenCalledOnce()
  expect(onLeft).not.toHaveBeenCalled()
  page.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))
  expect(onLeft).toHaveBeenCalledOnce()
})

it('初始化中取消會立即結束等待，遲到的會議會被釋放', async () => {
  const { meeting, container, controller, connect } = setup()
  let resolve!: (value: typeof meeting) => void
  init.mockReturnValue(
    new Promise(done => {
      resolve = done
    })
  )
  const joining = connect()
  await vi.waitFor(() => expect(init).toHaveBeenCalledOnce())
  controller.abort()
  await expect(joining).rejects.toMatchObject({ name: 'AbortError' })
  resolve(meeting)
  await vi.waitFor(() => expect(meeting.leave).toHaveBeenCalledOnce())
  expect(container.replaceChildren).not.toHaveBeenCalled()
})

it('等會議介面就緒時取消，不會在離會後套用預覽版面', async () => {
  const { meeting, element, controller, connect } = setup()
  const initialConfig = element.config
  let markReady: () => void = () => {
    throw new Error('Meeting UI readiness was not initialized')
  }
  const ready = new Promise<void>(resolve => {
    markReady = resolve
  })
  element.componentOnReady.mockReturnValue(ready)
  const joining = connect()
  await vi.waitFor(() => expect(element.componentOnReady).toHaveBeenCalledOnce())

  controller.abort()
  await expect(joining).rejects.toMatchObject({ name: 'AbortError' })
  markReady()
  await ready

  expect(meeting.leave).toHaveBeenCalledOnce()
  expect(element.remove).toHaveBeenCalledOnce()
  expect(element.config).toBe(initialConfig)
})
