// 只在紫色麥克風啟動期間查詢本站視訊是否散會。
export function watchRealtimeKitEnd(statusEndpoint: string, startedAt: number, onEnded: () => void) {
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined

  async function check() {
    let lastEndedAt: unknown
    try {
      const response = await fetch(statusEndpoint, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]) })
      if (response.ok) {
        const body: unknown = await response.json()
        if (body && typeof body === 'object' && 'lastEndedAt' in body) lastEndedAt = body.lastEndedAt
      }
    } catch (error) {
      // 網路失敗或逾時不是散會；錄音不中斷，下一輪再查。
      if (!(error instanceof TypeError || error instanceof SyntaxError || error instanceof DOMException)) throw error
    }
    if (controller.signal.aborted) return
    if (typeof lastEndedAt === 'number' && Number.isFinite(lastEndedAt) && lastEndedAt > startedAt) {
      onEnded()
      return
    }
    timer = setTimeout(() => void check(), 15_000)
  }

  void check()
  return () => {
    controller.abort()
    clearTimeout(timer)
  }
}
