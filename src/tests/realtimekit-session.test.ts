// 驗證視訊散會監測只停止當輪紫色麥克風，不把舊散會或錯誤當成新事件。
import { afterEach, expect, it, vi } from 'vite-plus/test'
import { watchRealtimeKitEnd } from '../client/realtimekit-session'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('不受舊散會或查詢失敗影響，直到本輪期間散會才通知一次', async () => {
  vi.useFakeTimers()
  const upstream = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ checkedAt: 500, lastEndedAt: 499 }))
    .mockResolvedValueOnce(new Response(null, { status: 502 }))
    .mockResolvedValueOnce(Response.json({ checkedAt: 30_500, lastEndedAt: 501 }))
  vi.stubGlobal('fetch', upstream)
  const onEnded = vi.fn()
  const cancel = watchRealtimeKitEnd('/status', performance.now(), onEnded)
  await vi.advanceTimersByTimeAsync(15_000)
  expect(onEnded).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(onEnded).toHaveBeenCalledOnce()
  expect(upstream).toHaveBeenCalledTimes(3)
  cancel()
})

it('先手動停錄再重開時，取消中的舊查詢不能停掉新錄音', async () => {
  vi.useFakeTimers()
  let resolveStale: (response: Response) => void = () => {
    throw new Error('Missing stale request resolver')
  }
  const stale = new Promise<Response>(resolve => {
    resolveStale = resolve
  })
  const upstream = vi
    .fn()
    .mockReturnValueOnce(stale)
    .mockResolvedValueOnce(Response.json({ checkedAt: 502, lastEndedAt: 501 }))
  vi.stubGlobal('fetch', upstream)
  const onEnded = vi.fn()
  const cancelOld = watchRealtimeKitEnd('/status', performance.now(), onEnded)
  cancelOld()
  const cancelNew = watchRealtimeKitEnd('/status', performance.now(), onEnded)
  resolveStale(Response.json({ checkedAt: 500, lastEndedAt: 501 }))
  await vi.advanceTimersByTimeAsync(0)
  expect(onEnded).not.toHaveBeenCalled()
  cancelNew()
})

it.each([-30_000, 30_000])('裝置時鐘偏移 %i 毫秒時只停止散會當時的錄音', async skew => {
  vi.useFakeTimers()
  const serverStart = new Date('2026-12-30T09:00:00Z').getTime()
  vi.setSystemTime(serverStart + skew)
  const previousEnd = serverStart - 10_000
  const newEnd = serverStart + 10_000
  const upstream = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ checkedAt: serverStart, lastEndedAt: previousEnd }))
    .mockResolvedValueOnce(Response.json({ checkedAt: serverStart + 15_000, lastEndedAt: newEnd }))
    .mockResolvedValueOnce(Response.json({ checkedAt: serverStart + 15_100, lastEndedAt: newEnd }))
  vi.stubGlobal('fetch', upstream)
  const onEnded = vi.fn()
  const cancel = watchRealtimeKitEnd('/status', performance.now(), onEnded)
  await vi.advanceTimersByTimeAsync(0)
  expect(onEnded).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(15_000)
  expect(onEnded).toHaveBeenCalledOnce()
  cancel()

  await vi.advanceTimersByTimeAsync(100)
  const cancelRestart = watchRealtimeKitEnd('/status', performance.now(), onEnded)
  await vi.advanceTimersByTimeAsync(0)
  expect(onEnded).toHaveBeenCalledOnce()
  cancelRestart()
})
