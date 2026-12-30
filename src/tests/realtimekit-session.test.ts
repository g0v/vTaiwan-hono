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
    .mockResolvedValueOnce(Response.json({ lastEndedAt: 499 }))
    .mockResolvedValueOnce(new Response(null, { status: 502 }))
    .mockResolvedValueOnce(Response.json({ lastEndedAt: 501 }))
  vi.stubGlobal('fetch', upstream)
  const onEnded = vi.fn()
  const cancel = watchRealtimeKitEnd('/status', 500, onEnded)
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
    .mockResolvedValueOnce(Response.json({ lastEndedAt: 501 }))
  vi.stubGlobal('fetch', upstream)
  const onEnded = vi.fn()
  const cancelOld = watchRealtimeKitEnd('/status', 500, onEnded)
  cancelOld()
  const cancelNew = watchRealtimeKitEnd('/status', 502, onEnded)
  resolveStale(Response.json({ lastEndedAt: 501 }))
  await vi.advanceTimersByTimeAsync(0)
  expect(onEnded).not.toHaveBeenCalled()
  cancelNew()
})
