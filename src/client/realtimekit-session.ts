// 只在紫色麥克風啟動期間查詢本站視訊是否散會。
export function watchRealtimeKitEnd(statusEndpoint: string, startedAt: number, onEnded: () => void) {
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  let serverStartedAt = Infinity

  async function check() {
    const elapsedAtRequest = performance.now() - startedAt
    let checkedAt: unknown
    let lastEndedAt: unknown
    try {
      const response = await fetch(statusEndpoint, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]) })
      if (response.ok) {
        const body: unknown = await response.json()
        if (body && typeof body === 'object' && 'checkedAt' in body && 'lastEndedAt' in body) {
          checkedAt = body.checkedAt
          lastEndedAt = body.lastEndedAt
        }
      }
    } catch (error) {
      // 網路失敗或逾時不是散會；錄音不中斷，下一輪再查。
      if (!(error instanceof TypeError || error instanceof SyntaxError || error instanceof DOMException)) throw error
    }
    if (controller.signal.aborted) return
    if (typeof checkedAt === 'number' && Number.isFinite(checkedAt)) {
      // 上行延遲會讓推算的錄音起點偏晚，保留歷次最早的估算值。
      serverStartedAt = Math.min(serverStartedAt, checkedAt - elapsedAtRequest)
      if (typeof lastEndedAt === 'number' && Number.isFinite(lastEndedAt) && lastEndedAt > serverStartedAt) {
        onEnded()
        return
      }
    }
    timer = setTimeout(() => void check(), 15_000)
  }

  void check()
  return () => {
    controller.abort()
    clearTimeout(timer)
  }
}
