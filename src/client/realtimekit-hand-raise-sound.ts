// 以加入會議的手勢啟用本機提示音，只通知其他參與者新舉手。
import type { RTKStore } from '@cloudflare/realtimekit'

export function prepareHandRaiseSound() {
  if (typeof AudioContext === 'undefined') return
  let context: AudioContext
  try {
    context = new AudioContext()
  } catch {
    // 沒有可用的音訊輸出時，仍可正常加入會議。
    return
  }
  void context.resume().catch(() => {
    // 瀏覽器可能封鎖音效，不影響會議。
  })

  return {
    play() {
      if (context.state !== 'running') return
      const start = context.currentTime
      const oscillator = context.createOscillator()
      const envelope = context.createGain()
      oscillator.frequency.value = 740
      envelope.gain.setValueAtTime(0, start)
      envelope.gain.linearRampToValueAtTime(0.13, start + 0.012)
      envelope.gain.exponentialRampToValueAtTime(0.001, start + 0.17)
      oscillator.connect(envelope).connect(context.destination)
      oscillator.start(start)
      oscillator.stop(start + 0.18)
    },
    close() {
      if (context.state !== 'closed') {
        void context.close().catch(() => {
          // 裝置或頁面已釋放音訊時，不干擾離會。
        })
      }
    },
  }
}

export function listenForRemoteHandRaises(store: RTKStore, self: { id: string; roomJoined: boolean }, play: () => void) {
  function raisedPeers() {
    const values: Record<string, unknown> = store.getAll()
    return new Set(
      Object.entries(values)
        .filter(([id, value]) => id !== self.id && typeof value === 'object' && value !== null && 'raised' in value && value.raised === true)
        .map(([id]) => id)
    )
  }

  let previous = raisedPeers()
  function onChange() {
    const next = raisedPeers()
    const hasNewHand = [...next].some(id => !previous.has(id))
    previous = next
    if (self.roomJoined && hasNewHand) play()
  }

  store.subscribe('*', onChange)
  return () => store.unsubscribe('*', onChange)
}
