// 驗證 RealtimeKit 畫面掛載、斷線重連與離會清理。
import { EventEmitter } from 'node:events'
import { afterEach, expect, it, vi } from 'vite-plus/test'
import { realtimeKitProvider } from '../client/realtimekit'

const init = vi.hoisted(() => vi.fn())
vi.mock('@cloudflare/realtimekit', () => ({ default: { init } }))
vi.mock('@cloudflare/realtimekit-ui/dist/esm/realtimekit-ui.js', () => ({ setNonce: vi.fn() }))

function setup() {
  const meeting = { self: new EventEmitter(), leave: vi.fn().mockResolvedValue(undefined) }
  const config = {
    root: {
      'rtk-screenshare-view': { children: ['rtk-name-tag'] },
      'rtk-controlbar': { children: ['rtk-screen-share-toggle'] },
    },
  }
  const element = {
    config,
    componentOnReady: vi.fn().mockImplementation(async () => {
      element.config = config
    }),
    remove: vi.fn(),
  }
  const container = { replaceChildren: vi.fn() }
  vi.stubGlobal('document', { querySelector: () => null, createElement: () => element })
  vi.stubGlobal('customElements', { whenDefined: () => Promise.resolve() })
  const controller = new AbortController()
  const onLeft = vi.fn()
  init.mockResolvedValue(meeting)
  const connect = () => realtimeKitProvider.connect(container as unknown as HTMLElement, 'token', controller.signal, onLeft)
  return { meeting, element, container, controller, onLeft, connect }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it('保留 preset 的分享控制項，讓窄版型也呈現原生分享預覽', async () => {
  const { connect, element } = setup()
  await connect()

  expect(element.config.root).toEqual({
    'rtk-screenshare-view': { children: ['rtk-name-tag'], props: { size: 'lg' } },
    'rtk-controlbar': { children: ['rtk-screen-share-toggle'] },
  })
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
