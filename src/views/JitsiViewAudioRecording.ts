// 管理會議錄音、分段計時、音檔轉錄佇列與瀏覽器通知。
import { createAudioRecorder, recordingErrorKey, recordingFilename } from '../lib/audio-recording'
import type { TranscriptEntry } from '../durable-objects/meeting-room'

interface AudioQueueItem {
  id: number
  blob: Blob
  timestamp: string
  startedAt: number
  size: number
}

interface RecordingContext {
  canUseMeetingFeatures: boolean
  isStartingAudio: boolean
  isRecordingAudio: boolean
  audioRecordingActive: boolean
  audioRecordingGeneration: number
  audioRecordingFinished: Promise<void> | null
  resolveAudioRecording: (() => void) | null
  audioMediaRecorder: MediaRecorder | null
  audioStream: MediaStream | null
  audioChunks: Blob[]
  audioRecordingTimer: ReturnType<typeof setTimeout> | null
  maxRecordingTime: number
  recordingTimeLeft: number
  countdownInterval: ReturnType<typeof setInterval> | null
  isPageVisible: boolean
  audioQueue: AudioQueueItem[]
  isProcessingQueue: boolean
  isTranscripting: boolean
  selectedAudioDeviceId: string
  transcriptionLanguage: string
  transcriptionApiUrl: string
  authUserData: { name?: string }
  meetingData: { recordingStartTime: number | null; recordingSpeaker: string | null }
  t(key: string): string
  $nextTick(callback: () => unknown): unknown
  addTranscriptData(entry: TranscriptEntry): void
  announceCapture(capturing: boolean): void
  syncRecordingStatus(): void
  stopAudioTest(): void
  startAudioRecording(): Promise<boolean>
  stopAudioRecording(): Promise<void>
  clearAudioRecordingTimers(): void
  cleanupAudioRecording(): void
  handleAudioRecordingError(error: unknown): void
  stopAudioRecordingForNextRound(): Promise<void>
  startNextRecordingRound(): Promise<void>
  processRecordedAudio(chunks: Blob[], mimeType: string, startedAt?: number): void
  sendAudioToTranscription(audioBlob: Blob, startedAt?: number): Promise<void>
  startQueueProcessing(): void
  processNextAudioInQueue(): Promise<void>
  stopQueueProcessing(): void
  requestNotificationPermission(): Promise<boolean>
  sendBrowserNotification(title: string, body: string): Promise<void>
}

export const audioRecordingMethods = {
  async toggleAudioRecording() {
    if (!this.canUseMeetingFeatures || this.isStartingAudio) return
    if (this.audioRecordingActive) {
      await this.stopAudioRecording()
    } else {
      // 通知授權不阻塞使用者按下麥克風後的錄音流程。
      void this.requestNotificationPermission().catch(error => console.error('通知授權失敗:', error))
      await this.startAudioRecording()
    }
  },

  async startAudioRecording() {
    if (!this.canUseMeetingFeatures || this.isStartingAudio || this.audioMediaRecorder) return false
    this.isStartingAudio = true
    this.audioRecordingActive = true
    const generation = this.audioRecordingGeneration
    try {
      if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        throw new DOMException('Audio recording unavailable', 'NotSupportedError')
      }
      this.stopAudioTest()
      if (!this.audioStream || !this.audioStream.getAudioTracks().some(track => track.readyState === 'live')) {
        this.audioStream?.getTracks().forEach(track => track.stop())
        const audioConstraints: MediaTrackConstraints = { echoCancellation: true, noiseSuppression: true }
        if (this.selectedAudioDeviceId) audioConstraints.deviceId = { exact: this.selectedAudioDeviceId }
        const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints, video: false })
        // 等待權限期間可能離頁或登出，遲到的音源必須立即釋放。
        if (generation !== this.audioRecordingGeneration || !this.canUseMeetingFeatures) {
          stream.getTracks().forEach(track => track.stop())
          return false
        }
        this.audioStream = stream
      }
      // 這一輪「開始說話」的時間：跟著音檔進佇列，轉錄完成後當條目的 timestamp（不是轉錄完成的時間）。
      const roundStartedAt = Date.now()
      const chunks: Blob[] = []
      const recorder = createAudioRecorder(this.audioStream, MediaRecorder)
      this.audioMediaRecorder = recorder
      this.audioChunks = chunks
      let finish: (() => void) | undefined
      this.audioRecordingFinished = new Promise(resolve => {
        finish = resolve
      })
      this.resolveAudioRecording = finish ?? null
      recorder.ondataavailable = event => {
        if (event.data.size > 0) chunks.push(event.data)
      }
      recorder.onstop = () => {
        if (generation !== this.audioRecordingGeneration) return
        this.audioMediaRecorder = null
        this.audioRecordingFinished = null
        this.resolveAudioRecording = null
        this.isRecordingAudio = false
        this.clearAudioRecordingTimers()
        // 每輪捕捉自己的 chunks 與格式，避免清理或下一輪改掉最後一段音檔。
        this.processRecordedAudio(chunks, recorder.mimeType, roundStartedAt)
        finish?.()
        if (this.audioRecordingActive) void this.startNextRecordingRound()
        else this.cleanupAudioRecording()
      }
      recorder.onerror = event => {
        if (generation !== this.audioRecordingGeneration) return
        this.handleAudioRecordingError('error' in event ? event.error : undefined)
      }
      recorder.start()
      this.isRecordingAudio = true
      // 錄音器真的啟動了才向 DO 宣告（不是按下按鈕或等待麥克風授權時）；第二輪起 announceCapture 會略過
      this.announceCapture(true)

      const speakerName = this.authUserData.name || this.t('jitsi.unknownSpeaker')
      this.meetingData.recordingStartTime = roundStartedAt
      this.meetingData.recordingSpeaker = speakerName
      this.syncRecordingStatus()

      this.recordingTimeLeft = Math.ceil(this.maxRecordingTime / 1000)
      this.countdownInterval = setInterval(() => {
        this.recordingTimeLeft = Math.max(0, this.recordingTimeLeft - 1)
      }, 1000)
      this.audioRecordingTimer = setTimeout(() => {
        void this.sendBrowserNotification(this.t('jitsi.notify.timeUp.title'), this.t('jitsi.notify.timeUp.body'))
        void this.stopAudioRecordingForNextRound().catch(error => this.handleAudioRecordingError(error))
      }, this.maxRecordingTime)
      return true
    } catch (error) {
      if (generation === this.audioRecordingGeneration) this.handleAudioRecordingError(error)
      return false
    } finally {
      if (generation === this.audioRecordingGeneration) this.isStartingAudio = false
    }
  },

  handleAudioRecordingError(error: unknown) {
    console.error('❌ 音訊錄製失敗:', error)
    this.cleanupAudioRecording()
    this.meetingData.recordingStartTime = null
    this.meetingData.recordingSpeaker = null
    this.syncRecordingStatus()
    alert(this.t(recordingErrorKey(error)))
  },

  async stopAudioRecording() {
    this.audioRecordingActive = false
    this.announceCapture(false)
    this.meetingData.recordingStartTime = null
    this.meetingData.recordingSpeaker = null
    this.syncRecordingStatus()
    this.clearAudioRecordingTimers()
    const finished = this.audioRecordingFinished
    if (this.audioMediaRecorder) {
      if (this.audioMediaRecorder.state !== 'inactive') this.audioMediaRecorder.stop()
      // stop() 的 dataavailable / stop 事件非同步，最後一段收齊前不丟棄錄音。
      await finished
    } else {
      this.cleanupAudioRecording()
    }
  },

  clearAudioRecordingTimers() {
    if (this.audioRecordingTimer) {
      clearTimeout(this.audioRecordingTimer)
      this.audioRecordingTimer = null
    }
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval)
      this.countdownInterval = null
    }
    this.recordingTimeLeft = 0
  },

  processRecordedAudio(chunks: Blob[], mimeType: string, startedAt?: number) {
    this.audioChunks = []
    if (chunks.length === 0) return
    const audioBlob = new Blob(chunks, { type: mimeType || chunks[0].type })
    const audioItem = {
      id: Date.now(),
      blob: audioBlob,
      timestamp: new Date().toISOString(),
      // 這段音檔開始錄的時間（Unix ms）；轉錄完成後當條目的 timestamp。
      startedAt: typeof startedAt === 'number' ? startedAt : Date.now(),
      size: audioBlob.size,
    }
    this.audioQueue.push(audioItem)
    this.startQueueProcessing()
  },

  async sendAudioToTranscription(audioBlob: Blob, startedAt?: number) {
    if (!this.canUseMeetingFeatures) return
    const formData = new FormData()
    formData.append('file', audioBlob, recordingFilename(audioBlob.type))
    const transcriptionUrl = `${this.transcriptionApiUrl}${this.transcriptionLanguage}`
    const response = await fetch(transcriptionUrl, { method: 'POST', body: formData })
    if (!response.ok) {
      if (response.status === 422) {
        console.log('🔇 音檔音量過低')
        return
      }
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    const result = await response.text()
    if (result) {
      // timestamp 用這段音檔「開始錄」的時間，不是轉錄完成的時間——音檔排隊再久，時間軸順序都不會亂。
      const timestamp = typeof startedAt === 'number' ? startedAt : Date.now()
      this.addTranscriptData({
        id: 'audio_' + timestamp,
        timestamp,
        speaker: this.authUserData.name || this.t('jitsi.unknownSpeaker'),
        text: result,
      })
    }
  },

  cleanupAudioRecording() {
    this.audioRecordingGeneration += 1
    this.audioRecordingActive = false
    // 離頁／登出（失去 meeting.join）／錄音錯誤都走這裡：一律向 DO 宣告停止，遠端名單才不會殘留
    this.announceCapture(false)
    this.isStartingAudio = false
    this.clearAudioRecordingTimers()
    if (this.audioMediaRecorder) {
      // 離頁／登出／失敗時丟棄該輪，禁止遲到的事件重新錄音或送出音檔。
      this.audioMediaRecorder.ondataavailable = null
      this.audioMediaRecorder.onstop = null
      this.audioMediaRecorder.onerror = null
      if (this.audioMediaRecorder.state !== 'inactive') this.audioMediaRecorder.stop()
    }
    this.resolveAudioRecording?.()
    this.resolveAudioRecording = null
    this.audioRecordingFinished = null
    if (this.audioStream) {
      this.audioStream.getTracks().forEach(t => t.stop())
      this.audioStream = null
    }
    this.audioMediaRecorder = null
    this.audioChunks = []
    this.isRecordingAudio = false
    this.recordingTimeLeft = 0
  },

  handleVisibilityChange() {
    const wasVisible = this.isPageVisible
    this.isPageVisible = !document.hidden
    if (wasVisible && !this.isPageVisible && this.isRecordingAudio) {
      void this.sendBrowserNotification(this.t('jitsi.notify.autoMode.title'), this.t('jitsi.notify.autoMode.body'))
    }
  },

  async requestNotificationPermission() {
    if (!('Notification' in window)) return false
    if (Notification.permission === 'default') {
      return (await Notification.requestPermission()) === 'granted'
    }
    return Notification.permission === 'granted'
  },

  async stopAudioRecordingForNextRound() {
    this.clearAudioRecordingTimers()
    if (this.audioMediaRecorder && this.audioMediaRecorder.state !== 'inactive') this.audioMediaRecorder.stop()
    this.isRecordingAudio = false
    this.recordingTimeLeft = 0
  },

  async startNextRecordingRound() {
    if (!this.audioRecordingActive || !this.canUseMeetingFeatures) return
    const started = await this.startAudioRecording()
    if (!started) {
      void this.sendBrowserNotification(this.t('jitsi.notify.autoError.title'), this.t('jitsi.notify.autoError.body'))
    }
  },

  startQueueProcessing() {
    if (this.isProcessingQueue || this.audioQueue.length === 0) return
    this.isProcessingQueue = true
    void this.processNextAudioInQueue().catch(error => console.error('processNextAudioInQueue failed:', error))
  },

  async processNextAudioInQueue() {
    const audioItem = this.audioQueue.shift()
    if (!audioItem) {
      this.stopQueueProcessing()
      return
    }
    try {
      this.isTranscripting = true
      await this.sendAudioToTranscription(audioItem.blob, audioItem.startedAt)
      if (this.audioQueue.length > 0) {
        this.$nextTick(() => this.processNextAudioInQueue())
      } else {
        this.stopQueueProcessing()
      }
    } catch (error) {
      console.error('processNextAudioInQueue failed:', error)
      if (this.audioQueue.length > 0) {
        this.$nextTick(() => this.processNextAudioInQueue())
      } else {
        this.stopQueueProcessing()
      }
    } finally {
      this.isTranscripting = false
    }
  },

  stopQueueProcessing() {
    this.isProcessingQueue = false
  },
  clearAudioQueue() {
    this.audioQueue = []
  },

  async sendBrowserNotification(title: string, body: string) {
    try {
      const hasPermission = await this.requestNotificationPermission()
      if (!hasPermission) return
      const notification = new Notification(title, { body })
      notification.onclick = () => window.focus()
    } catch (error) {
      console.error('❌ 發送通知失敗:', error)
    }
  },
} satisfies ThisType<RecordingContext>
