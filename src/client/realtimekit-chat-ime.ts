// 阻止 RealtimeKit 聊天室把輸入法確認鍵當成送出鍵。
export function protectChatComposition(event: KeyboardEvent) {
  // Safari 的確認鍵可能未標記 isComposing，但仍會帶 IME 鍵碼。
  if (event.key !== 'Enter' || (!event.isComposing && event.keyCode !== 229)) return
  const path = event.composedPath()
  if (!(path[0] instanceof HTMLTextAreaElement)) return
  const inChat = path.some(node => node instanceof HTMLElement && (node.localName === 'rtk-chat-composer-view' || node.localName === 'rtk-chat-composer-ui'))
  // 不取消預設動作，讓注音輸入法仍可用 Enter 確認選字。
  if (inChat) event.stopPropagation()
}
