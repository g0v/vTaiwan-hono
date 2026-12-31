// 僅在入會時載入視訊套件，並將媒體與事件的生命週期限制於該次連線。
import type {} from '@cloudflare/realtimekit-ui/loader'
import { recoveryWindowMs, type MeetingRecovery } from '../lib/realtimekit-recovery'
import { protectChatComposition } from './realtimekit-chat-ime'
import { listenForRemoteHandRaises, prepareHandRaiseSound } from './realtimekit-hand-raise-sound'
import localPreviewStyles from './realtimekit-local-preview.css?inline'
import { watchRealtimeKitEnd } from './realtimekit-session'

type HandRaiseSound = ReturnType<typeof prepareHandRaiseSound>
type RecoveryAttempt = MeetingRecovery & { readonly deadline: number }
type OnLeft = (state?: string, recovery?: RecoveryAttempt) => void

const tokenEndpoint = '/api/realtimekit-token'

async function loadMeetingUI(nonce: string | undefined) {
  // 預設 loader 使用 @vite-ignore，這個入口會明列每個元件的分包。
  const ui = await import('@cloudflare/realtimekit-ui/dist/esm/realtimekit-ui.js')
  if (nonce) ui.setNonce(nonce)
  await customElements.whenDefined('rtk-meeting')
}

function raisedHandIcon(container: HTMLElement) {
  // 子母畫面會將 SVG 轉為獨立圖片，須先解析頁面的色彩變數。
  const stroke = window.getComputedStyle?.(container).getPropertyValue('--color-vt-wheat-yellow').trim() || 'currentColor'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 16V5a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v6a8 8 0 0 1-14 5l-3-4a1.5 1.5 0 0 1 2.3-1.9Z"/></svg>`
}

async function connectRealtimeKit(container: HTMLElement, token: string, signal: AbortSignal, onLeft: OnLeft, handRaiseSound?: HandRaiseSound, recovery?: RecoveryAttempt) {
  const nonce = document.querySelector<HTMLMetaElement>('meta[property="csp-nonce"]')?.nonce
  const [{ default: RealtimeKit }, { registerAddons }, { default: HandRaise }] = await Promise.all([
    import('@cloudflare/realtimekit'),
    import('@cloudflare/realtimekit-ui'),
    import('@cloudflare/realtimekit-ui-addons/hand-raise'),
    loadMeetingUI(nonce),
  ])
  signal.throwIfAborted()
  const meeting = await RealtimeKit.init({ authToken: token, defaults: { audio: false, video: false } })
  const element = document.createElement('rtk-meeting')
  let closed = false
  let stopHandRaiseSound: (() => void) | undefined
  let joined: MeetingRecovery | undefined
  let deadline = recovery?.deadline
  let recoveryTimer: ReturnType<typeof setTimeout> | undefined

  function stopRecovery() {
    close()
    onLeft('failed')
  }

  function startRecoveryWindow() {
    if (recoveryTimer !== undefined) return
    deadline ??= Date.now() + recoveryWindowMs
    recoveryTimer = setTimeout(stopRecovery, Math.max(0, deadline - Date.now()))
  }

  function handleJoined({ reconnected }: { reconnected: boolean }) {
    const sessionId = meeting.meta.sessionId
    const expectedSession = joined?.sessionId ?? recovery?.sessionId
    // SDK 自行重連與重新初始化都要核對場次，防止簽發後原場次才結束。
    const timedOut = deadline !== undefined && Date.now() >= deadline
    const unknownSession = (reconnected || deadline !== undefined) && !expectedSession
    if (timedOut || unknownSession || (expectedSession && sessionId !== expectedSession)) {
      stopRecovery()
      return
    }
    clearTimeout(recoveryTimer)
    recoveryTimer = undefined
    deadline = undefined
    if (sessionId && meeting.self.peerId) joined = { sessionId, peerId: meeting.self.peerId }
  }

  function styleLocalPreview(event: Event) {
    const [tile] = event.composedPath()
    if (!(tile instanceof HTMLElement) || tile.localName !== 'rtk-screenshare-view' || !tile.classList.contains('isSelf')) return
    // UI Kit 未公開影片容器的 CSS part；只調整本機分享格，不動接收端播放器。
    const root = tile.shadowRoot
    if (!root || root.querySelector('style[data-vtaiwan-screenshare-preview]')) return
    const style = document.createElement('style')
    if (nonce) style.nonce = nonce
    style.dataset.vtaiwanScreensharePreview = ''
    style.textContent = localPreviewStyles
    tile.dataset.vtaiwanScreensharePreview = ''
    root.append(style)
  }

  function detach() {
    if (closed) return
    closed = true
    signal.removeEventListener('abort', close)
    window.removeEventListener('pagehide', handlePageHide)
    clearTimeout(recoveryTimer)
    meeting.self.removeListener('roomJoined', handleJoined)
    meeting.self.removeListener('roomLeft', handleLeft)
    container.removeEventListener('screensharePlay', styleLocalPreview)
    container.removeEventListener('keydown', protectChatComposition, { capture: true })
    stopHandRaiseSound?.()
    handRaiseSound?.close()
    element.remove()
  }

  function close() {
    if (closed) return
    detach()
    void meeting.leave().catch(() => {})
  }

  function handlePageHide({ persisted }: PageTransitionEvent) {
    close()
    // 返回上一頁快取時，回到加入畫面，而不是留在已拆除的會議。
    if (persisted) window.addEventListener('pageshow', () => onLeft(), { once: true })
  }

  function handleLeft({ state }: { state: string }) {
    // SDK 會自行嘗試重連，耗盡重試才發出 failed。
    if (state === 'disconnected') {
      startRecoveryWindow()
      return
    }
    const expiresAt = deadline ?? Date.now() + recoveryWindowMs
    if (state === 'failed' || state === 'rejected') close()
    else detach()
    if (state === 'failed' && joined && Date.now() < expiresAt) onLeft(state, { ...joined, deadline: expiresAt })
    else onLeft(state)
  }

  try {
    signal.throwIfAborted()
    signal.addEventListener('abort', close, { once: true })
    // 關閉分頁不會卸載 Vue 元件；切換分頁則不應離會。
    window.addEventListener('pagehide', handlePageHide)
    if (recovery) {
      if (Date.now() >= recovery.deadline) throw new Error('Meeting recovery expired')
      startRecoveryWindow()
    }
    meeting.self.addListener('roomJoined', handleJoined)
    meeting.self.addListener('roomLeft', handleLeft)
    container.addEventListener('screensharePlay', styleLocalPreview)
    container.addEventListener('keydown', protectChatComposition, { capture: true })
    // 交給 UI Kit 加入並處理候會室，避免手動 join 後被重複加入。
    element.mode = 'fill'
    element.showSetupScreen = false
    element.meeting = meeting
    container.replaceChildren(element)
    const [, handRaise] = await Promise.all([
      element.componentOnReady(),
      HandRaise.init({ meeting, canRaiseHand: true, handRaiseIcon: raisedHandIcon(container) }).catch((error: unknown) => {
        // 舉手的同步儲存若逾時，仍保留視訊會議。
        if (!closed) console.warn('[RealtimeKit] 無法啟用舉手', { name: error instanceof Error ? error.name : 'Unknown' })
        return undefined
      }),
    ])
    signal.throwIfAborted()
    if (closed) throw new DOMException('Meeting closed during setup', 'AbortError')
    const handRaiseStore = handRaise && meeting.stores.stores.get('handRaise')
    if (handRaiseStore && handRaiseSound) {
      stopHandRaiseSound = listenForRemoteHandRaises(handRaiseStore, meeting.self, () => handRaiseSound.play())
    }
    // 用 preset 產生的版面註冊 addon，保留既有控制與本機分享預覽。
    const config = handRaise ? registerAddons([handRaise], meeting, element.config) : element.config
    const view = config.root?.['rtk-screenshare-view']
    const viewConfig = Array.isArray(view) ? { children: view } : view
    element.config = {
      ...config,
      root: {
        ...config.root,
        'rtk-screenshare-view': { ...viewConfig, props: { ...viewConfig?.props, size: 'lg' } },
      },
    }
    return close
  } catch (error) {
    close()
    throw error
  }
}

export const realtimeKitProvider = {
  tokenEndpoint,
  prepareAudio: prepareHandRaiseSound,
  watchEnd(startedAt: number, onEnded: () => void) {
    return watchRealtimeKitEnd(`${tokenEndpoint}/status`, startedAt, onEnded)
  },
  async connect(container: HTMLElement, token: string, signal: AbortSignal, onLeft: OnLeft, handRaiseSound?: HandRaiseSound, recovery?: RecoveryAttempt) {
    signal.throwIfAborted()
    const aborted = new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }))
    return Promise.race([connectRealtimeKit(container, token, signal, onLeft, handRaiseSound, recovery), aborted])
  },
}
