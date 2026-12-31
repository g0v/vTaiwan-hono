// 驗證 Jitsi 視訊啟動逾時及離會流程。
import { EventEmitter } from 'node:events'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import JitsiView from '../views/JitsiView.vue'

type TestContext = {
  jitsiApi: {
    executeCommand: ReturnType<typeof vi.fn>
    removeListener: ReturnType<typeof vi.fn>
    dispose: ReturnType<typeof vi.fn>
  } | null
  hasJoined: boolean
  joinError: string
  showLeaveConfirm: boolean
  leaveFallbackTimer: ReturnType<typeof setTimeout> | null
  $refs: { jitsiContainer: { innerHTML: string } }
  disarmBackGuard: ReturnType<typeof vi.fn>
  jitsiStartupTimer: ReturnType<typeof setTimeout> | null
  clearJitsiStartupTimer: () => void
  closeHandRaiseSound: () => void
  handleMeetingLeft: () => void
}

const methods = JitsiView.methods as unknown as {
  confirmLeaveMeeting: (this: TestContext) => void
  handleMeetingLeft: (this: TestContext) => void
  clearJitsiStartupTimer: (this: TestContext) => void
  closeHandRaiseSound: (this: TestContext) => void
  initializeJitsiMeet: (this: TestContext, token: string) => void
}

function meetingContext(): TestContext {
  const context: TestContext = {
    jitsiApi: { executeCommand: vi.fn(), removeListener: vi.fn(), dispose: vi.fn() },
    hasJoined: true,
    joinError: '',
    showLeaveConfirm: true,
    leaveFallbackTimer: null,
    jitsiStartupTimer: null,
    clearJitsiStartupTimer: () => methods.clearJitsiStartupTimer.call(context),
    closeHandRaiseSound: () => methods.closeHandRaiseSound.call(context),
    $refs: { jitsiContainer: { innerHTML: '<iframe></iframe>' } },
    disarmBackGuard: vi.fn(),
    handleMeetingLeft: () => methods.handleMeetingLeft.call(context),
  }
  return context
}

describe('Jitsi 視訊 iframe 啟動', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it.each([{ state: 'silent' }, { state: 'ready' }, { state: 'fatal (Jitsi)', event: { error: { isFatal: true } } }, { state: 'fatal (文件)', event: { isFatal: true } }])(
    '處理 iframe 的 $state 狀態',
    ({ state, event }) => {
      vi.useFakeTimers()
      class JitsiApi extends EventEmitter {
        dispose = vi.fn()
      }
      vi.stubGlobal('window', { JitsiMeetExternalAPI: JitsiApi })
      const context = meetingContext()
      methods.initializeJitsiMeet.call(context, 'token')
      const api = context.jitsiApi as unknown as JitsiApi
      if (state === 'ready') api.emit('browserSupport', { supported: true })
      if (event) {
        api.emit('errorOccurred', event)
        expect(context.hasJoined).toBe(false)
      }

      vi.advanceTimersByTime(30000)

      if (state === 'ready') {
        expect(context.hasJoined).toBe(true)
        expect(context.joinError).toBe('')
        expect(api.dispose).not.toHaveBeenCalled()
      } else {
        expect(context.hasJoined).toBe(false)
        expect(context.joinError).toBe('jitsi.joinFailed')
        expect(context.$refs.jitsiContainer.innerHTML).toBe('')
        expect(api.dispose).toHaveBeenCalledOnce()
        expect(context.disarmBackGuard).toHaveBeenCalledOnce()
      }
    }
  )
})

describe('Jitsi 離開會議確認', () => {
  afterEach(() => vi.useRealTimers())

  it('iframe 沒有回傳離會事件時，仍會移除會議並回到加入畫面', () => {
    vi.useFakeTimers()
    const context = meetingContext()
    const api = context.jitsiApi!

    methods.confirmLeaveMeeting.call(context)
    expect(api.executeCommand).toHaveBeenCalledWith('hangup')

    vi.advanceTimersByTime(1000)
    expect(api.dispose).toHaveBeenCalledOnce()
    expect(context.jitsiApi).toBeNull()
    expect(context.$refs.jitsiContainer.innerHTML).toBe('')
    expect(context.hasJoined).toBe(false)
    expect(context.disarmBackGuard).toHaveBeenCalledOnce()
  })

  it('Jitsi 有回傳離會事件時，取消備援清理', () => {
    vi.useFakeTimers()
    const context = meetingContext()
    const api = context.jitsiApi!

    methods.confirmLeaveMeeting.call(context)
    context.handleMeetingLeft()
    vi.advanceTimersByTime(1000)

    expect(api.dispose).toHaveBeenCalledOnce()
    expect(context.disarmBackGuard).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('iframe 指令拋錯時，立即清理會議畫面', () => {
    const context = meetingContext()
    const api = context.jitsiApi!
    api.executeCommand.mockImplementation(() => {
      throw new Error('iframe unavailable')
    })
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      methods.confirmLeaveMeeting.call(context)

      expect(api.dispose).toHaveBeenCalledOnce()
      expect(context.hasJoined).toBe(false)
      expect(context.disarmBackGuard).toHaveBeenCalledOnce()
    } finally {
      log.mockRestore()
    }
  })
})
