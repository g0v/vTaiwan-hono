// 僅在入會時載入視訊套件，並將媒體與事件的生命週期限制於該次連線。
import type {} from '@cloudflare/realtimekit-ui/loader'
import localPreviewStyles from './realtimekit-local-preview.css?inline'

async function loadMeetingUI(nonce: string | undefined) {
  // 預設 loader 使用 @vite-ignore，這個入口會明列每個元件的分包。
  const ui = await import('@cloudflare/realtimekit-ui/dist/esm/realtimekit-ui.js')
  if (nonce) ui.setNonce(nonce)
  await customElements.whenDefined('rtk-meeting')
}

async function connectRealtimeKit(container: HTMLElement, token: string, signal: AbortSignal, onLeft: () => void) {
  const nonce = document.querySelector<HTMLMetaElement>('meta[property="csp-nonce"]')?.nonce
  const [{ default: RealtimeKit }] = await Promise.all([import('@cloudflare/realtimekit'), loadMeetingUI(nonce)])
  signal.throwIfAborted()
  const meeting = await RealtimeKit.init({ authToken: token, defaults: { audio: false, video: false } })
  const element = document.createElement('rtk-meeting')
  let closed = false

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
    meeting.self.removeListener('roomLeft', handleLeft)
    container.removeEventListener('screensharePlay', styleLocalPreview)
    element.remove()
  }

  function close() {
    if (closed) return
    detach()
    void meeting.leave().catch(() => {})
  }

  function handleLeft({ state }: { state: string }) {
    // SDK 會自行嘗試重連，耗盡重試才發出 failed。
    if (state === 'disconnected') return
    if (state === 'failed' || state === 'rejected') close()
    else detach()
    onLeft()
  }

  try {
    signal.throwIfAborted()
    signal.addEventListener('abort', close, { once: true })
    meeting.self.addListener('roomLeft', handleLeft)
    container.addEventListener('screensharePlay', styleLocalPreview)
    // 交給 UI Kit 加入並處理候會室，避免手動 join 後被重複加入。
    element.mode = 'fill'
    element.showSetupScreen = false
    element.meeting = meeting
    container.replaceChildren(element)
    // UI Kit 會先從 preset 產生版面；只覆寫分享格，避免 sm/md 把分享者的原生預覽藏起來。
    await element.componentOnReady()
    signal.throwIfAborted()
    if (closed) throw new DOMException('Meeting closed during setup', 'AbortError')
    const config = element.config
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
  tokenEndpoint: '/api/realtimekit-token',
  async connect(container: HTMLElement, token: string, signal: AbortSignal, onLeft: () => void) {
    signal.throwIfAborted()
    const aborted = new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }))
    return Promise.race([connectRealtimeKit(container, token, signal, onLeft), aborted])
  },
}
