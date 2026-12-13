// 管理即時逐字稿的 WebSocket 連線、同步佇列與歷史會議讀寫。
import type { MeetingSession, ServerMessage, TranscriptEntry } from '../durable-objects/meeting-room'

type MeetingWrite =
  | { type: 'save_entry'; entry: TranscriptEntry }
  | { type: 'delete_entry'; timestamp: number }
  | { type: 'update_meeting'; recorder_uid: string | null }
  | { type: 'sync_recording'; recording_speaker: string | null; recording_start_time: number | null }
  | { type: 'capture_status'; capturing: boolean }

interface MeetingContext {
  today: string
  isHistoricalDate: boolean
  meetingData: { recorder?: string; recordingSpeaker: string | null; recordingStartTime: number | null }
  transcriptData: Record<string, TranscriptEntry>
  authUserData: { uid?: string }
  isRecorder: boolean
  ws: WebSocket | null
  wsPendingMessages: MeetingWrite[]
  wsReady: boolean
  wsInitTimer: ReturnType<typeof setTimeout> | null
  wsRetryTimer: ReturnType<typeof setTimeout> | null
  wsRetryAttempt: number
  capturers: Extract<ServerMessage, { type: 'capture_list' }>['capturers']
  captureSyncLost: boolean
  captureAnnounced: boolean
  connectToMeeting(): void
  connectMeetingWs(retrying?: boolean): void
  disconnectWs(): void
  handleWsMessage(msg: ServerMessage): void
  sendMeetingMessage(msg: MeetingWrite): void
  loadHistoricalData(): Promise<void>
}

export const meetingMethods = {
  updateMeetingData() {
    this.sendMeetingMessage({
      type: 'update_meeting',
      recorder_uid: this.meetingData.recorder || null,
    })
  },

  syncRecordingStatus() {
    this.sendMeetingMessage({
      type: 'sync_recording',
      recording_speaker: this.meetingData.recordingSpeaker || null,
      recording_start_time: this.meetingData.recordingStartTime || null,
    })
  },

  /**
   * 向 DO 宣告本連線的錄音狀態。只在狀態真的改變時送：
   * 換段重啟錄音器時 captureAnnounced 已是 true，不會重送，名單不閃。
   */
  announceCapture(capturing: boolean) {
    if (this.captureAnnounced === capturing) return
    this.captureAnnounced = capturing
    this.sendMeetingMessage({ type: 'capture_status', capturing })
  },

  saveTranscriptEntry(entry: TranscriptEntry) {
    if (this.isHistoricalDate) {
      fetch(`/api/meeting/${this.today}/transcript`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      }).catch(err => console.error('saveTranscriptEntry (REST) failed:', err))
      return
    }
    this.sendMeetingMessage({ type: 'save_entry', entry })
  },

  deleteTranscriptEntry(timestamp: number) {
    if (this.isHistoricalDate) {
      fetch(`/api/meeting/${this.today}/transcript/${timestamp}`, { method: 'DELETE' }).catch(err => console.error('deleteTranscriptEntry (REST) failed:', err))
      return
    }
    this.sendMeetingMessage({ type: 'delete_entry', timestamp })
  },

  // 送出 WebSocket 訊息；若尚未取得快照則排入暫存佇列。
  sendMeetingMessage(msg: MeetingWrite) {
    if (this.wsReady && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg))
    } else {
      this.wsPendingMessages.push(msg)
    }
  },

  onDateChange(newDate: string) {
    const parts = newDate.split('-')
    this.today = parts[0] + parts[1] + parts[2]
    this.connectToMeeting()
  },

  // ─── 會議連線管理 ─────────────────────────────────────────────────────────

  // 決定今日用 WebSocket 還是歷史用 REST，並執行連線 / 載入
  connectToMeeting() {
    if (this.isHistoricalDate) {
      this.disconnectWs()
      void this.loadHistoricalData()
    } else {
      this.connectMeetingWs()
    }
  },

  // 建立（或重建）WebSocket 連線到今日的 MeetingRoom DO
  connectMeetingWs(retrying = false) {
    this.disconnectWs()
    if (retrying) this.captureSyncLost = true
    else this.wsRetryAttempt = 0
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    const ws = new WebSocket(`${protocol}//${location.host}/api/meeting/ws/${this.today}`)
    this.ws = ws
    const transcriptDeltas: ServerMessage[] = []
    // 握手成功但沒收到 init（例如 D1 讀取失敗）時，仍應重試且不送出佇列。
    this.wsInitTimer = setTimeout(() => {
      if (this.ws === ws && !this.wsReady) ws.close(4000, 'Meeting snapshot timeout')
    }, 15_000)

    ws.onmessage = event => {
      if (this.ws !== ws) return
      try {
        const msg = JSON.parse(event.data) as ServerMessage
        // DO 已經接受連線、仍在讀 D1 時可能先送來逐字稿差量。
        if (!this.wsReady && (msg.type === 'entry_saved' || msg.type === 'entry_deleted')) {
          transcriptDeltas.push(msg)
          return
        }
        this.handleWsMessage(msg)
        if (msg.type !== 'init' || this.wsReady) return
        for (const delta of transcriptDeltas.splice(0)) this.handleWsMessage(delta)
        clearTimeout(this.wsInitTimer ?? undefined)
        this.wsInitTimer = null
        this.wsReady = true
        this.captureSyncLost = false
        this.wsRetryAttempt = 0
        // capture_status 只送當下狀態；已停止時先聲明 false，再補送可能仍含舊開始狀態的訊息。
        const pending = this.wsPendingMessages.splice(0).filter(msg => msg.type !== 'capture_status')
        if (!this.captureAnnounced && pending.some(msg => msg.type === 'sync_recording')) {
          ws.send(JSON.stringify({ type: 'capture_status', capturing: false }))
        }
        for (const pendingMessage of pending) ws.send(JSON.stringify(pendingMessage))
        if (this.captureAnnounced) ws.send(JSON.stringify({ type: 'capture_status', capturing: true }))
      } catch (err) {
        console.error('[WS] 解析訊息失敗:', err)
      }
    }

    ws.onclose = () => {
      if (this.ws !== ws) return
      clearTimeout(this.wsInitTimer ?? undefined)
      this.wsInitTimer = null
      this.wsReady = false
      this.ws = null
      // 意外斷線：名單失去即時性，但本機錄音與待送逐字稿都要保留。
      // 注意：WebSocket 斷了不代表本機錄音停了，audioRecordingActive 與 captureAnnounced 都不動。
      this.capturers = []
      this.captureSyncLost = true
      if (this.isHistoricalDate) return
      const retryDelay = Math.min(30_000, 1000 * 2 ** Math.min(this.wsRetryAttempt, 5))
      this.wsRetryAttempt += 1
      this.wsRetryTimer = setTimeout(() => {
        this.wsRetryTimer = null
        if (!this.isHistoricalDate) this.connectMeetingWs(true)
      }, retryDelay)
    }

    ws.onerror = err => {
      console.error('[WS] 連線錯誤:', err)
    }
  },

  // 關閉現有的 WebSocket 連線（如有）
  disconnectWs() {
    clearTimeout(this.wsInitTimer ?? undefined)
    this.wsInitTimer = null
    this.wsReady = false
    if (this.wsRetryTimer !== null) {
      clearTimeout(this.wsRetryTimer)
      this.wsRetryTimer = null
    }
    if (this.ws) {
      this.ws.onclose = null // 防止觸發重連
      this.ws.close()
      this.ws = null
    }
    // 主動斷線（切歷史日期／離頁）：onclose 已被拔掉不會跑，清空名單要在這裡做；
    // 這是刻意斷的，不是「無法同步」
    this.capturers = []
    this.captureSyncLost = false
  },

  // 處理來自 DO 的 WebSocket 訊息（差量更新 or 初始快照）
  handleWsMessage(msg: ServerMessage) {
    switch (msg.type) {
      case 'init':
        this.meetingData = {
          recorder: msg.meeting.recorderUid || '',
          recordingSpeaker: msg.meeting.recordingSpeaker || null,
          recordingStartTime: msg.meeting.recordingStartTime || null,
        }
        this.transcriptData = msg.transcripts || {}
        this.isRecorder = this.meetingData.recorder === this.authUserData.uid
        this.capturers = msg.capturers || []
        break

      case 'capture_list':
        this.capturers = msg.capturers || []
        break

      case 'entry_saved':
        this.transcriptData = {
          ...this.transcriptData,
          [String(msg.entry.timestamp)]: msg.entry,
        }
        break

      case 'entry_deleted': {
        const updated = { ...this.transcriptData }
        delete updated[String(msg.timestamp)]
        this.transcriptData = updated
        break
      }

      case 'meeting_updated':
        this.meetingData = { ...this.meetingData, recorder: msg.recorder_uid || '' }
        this.isRecorder = this.meetingData.recorder === this.authUserData.uid
        break

      case 'recording_synced':
        this.meetingData = {
          ...this.meetingData,
          recordingSpeaker: msg.recording_speaker || null,
          recordingStartTime: msg.recording_start_time || null,
        }
        break

      case 'error':
        console.error('[WS] 伺服器錯誤:', msg.message)
        break
    }
  },

  // 歷史日期：從 D1 REST API 一次性載入快照（不建 WebSocket）
  async loadHistoricalData() {
    try {
      const res = await fetch(`/api/meeting/${this.today}`)
      if (!res.ok) {
        console.error('loadHistoricalData failed:', res.status)
        return
      }
      const data = (await res.json()) as { meeting: MeetingSession; transcripts: Record<string, TranscriptEntry> }
      this.meetingData = {
        recorder: data.meeting.recorderUid || '',
        recordingSpeaker: data.meeting.recordingSpeaker || null,
        recordingStartTime: data.meeting.recordingStartTime || null,
      }
      this.transcriptData = data.transcripts || {}
      this.isRecorder = this.meetingData.recorder === this.authUserData.uid
    } catch (err) {
      console.error('loadHistoricalData error:', err)
    }
  },
} satisfies ThisType<MeetingContext>
