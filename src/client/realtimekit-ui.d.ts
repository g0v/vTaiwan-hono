// 宣告 UI Kit 可由 Vite 靜態分析分包的 Stencil 入口。
declare module '@cloudflare/realtimekit-ui/dist/esm/realtimekit-ui.js' {
  export function setNonce(nonce: string): void
}
