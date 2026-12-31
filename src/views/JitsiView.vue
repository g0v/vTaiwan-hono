<template>
  <!-- 高度由 App.vue 的 fitViewport 外框（100svh 扣掉 NavBar 後的剩餘空間）決定，這裡一律 h-full 往下傳，
       不再自行計算 100vh——Android 的 100vh 比可視區高，會把 Jitsi 工具列推到畫面外。 -->
  <div class="flex h-full w-full">
    <!-- 視訊會議區域 -->
    <div :class="['h-full min-w-0 transition-all duration-300', showTranscript && !isMobile ? 'w-[62%]' : 'w-full']">
      <!-- 加入會議按鈕 -->
      <!-- overflow-y-auto：橫向手機等極矮畫面下，外框不捲動，由這一區自己捲 -->
      <div v-if="!hasJoined" class="flex h-full items-center justify-center overflow-y-auto bg-gray-100 px-4">
        <div class="text-center">
          <h2 class="mb-4 text-2xl font-bold text-gray-800">{{ t('jitsi.title') }}</h2>
          <p class="mb-6 text-gray-600">{{ t('jitsi.ready', { room }) }}</p>
          <input
            v-if="!videoProvider"
            v-model="joinMeetingName"
            class="mb-4 w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-jade-green focus:outline-hidden"
            :placeholder="t('jitsi.namePlaceholder')"
          />
          <button
            type="button"
            :disabled="Boolean(joinController)"
            class="rounded-lg bg-jade-green px-6 py-3 text-white transition-colors hover:bg-jade-green/90 disabled:opacity-60"
            @click="joinMeeting()"
          >
            {{ t(joinController ? 'jitsi.joining' : 'jitsi.join') }}
          </button>
          <p v-if="joinError" class="mt-3 text-sm text-red-700" role="alert">{{ t(joinError) }}</p>
          <br />
          <template v-if="!authSession">
            <p class="text-sm text-gray-600">{{ t('jitsi.loginHint') }}</p>
            <button type="button" class="mt-3 rounded-lg border border-jade-green px-5 py-2 text-jade-green transition-colors hover:bg-jade-green/10" @click="requestLogin">
              {{ t('common.registerLogin') }}
            </button>
          </template>
          <p v-else-if="!canUseMeetingFeatures && !joinError" class="text-sm text-gray-600">{{ t('jitsi.noPermission') }}</p>
        </div>
      </div>
      <div ref="jitsiContainer" class="h-full w-full" :class="{ hidden: !hasJoined }"></div>
    </div>

    <!-- 寬螢幕逐字稿面板 -->
    <div v-if="showTranscript && !isMobile" class="h-full w-[62%] md:w-[38%]">
      <JitsiTranscriptPanel
        @close="hideTranscript"
        :user-data="authUserData"
        :transcript-data="transcriptData"
        :is-recorder="isRecorder"
        :selected-date="selectedDate"
        @add-data="addTranscriptData"
        @update-data="updateTranscriptData"
        @delete-data="deleteTranscriptData"
        @i-am-recorder="toggleRecorder"
        @date-change="onDateChange"
      />
    </div>

    <!-- 窄螢幕抽屜式逐字稿面板 -->
    <div
      v-if="isMobile"
      :class="['fixed inset-y-0 right-0 z-50 transform transition-transform duration-300 ease-in-out', showTranscript ? 'translate-x-0' : 'translate-x-full']"
      :style="{ width: drawerWidth + 'px' }"
    >
      <div class="h-full bg-white shadow-xl">
        <div
          class="absolute top-1/2 left-0 flex h-16 w-4 -translate-x-4 -translate-y-1/2 transform cursor-col-resize items-center justify-center rounded-l-lg bg-gray-300 transition hover:bg-gray-400"
          @mousedown="startDragging"
          @touchstart="startDragging"
        >
          <div class="h-8 w-1 rounded-sm bg-gray-500"></div>
        </div>
        <JitsiTranscriptPanel
          @close="hideTranscript"
          :user-data="authUserData"
          :transcript-data="transcriptData"
          :is-recorder="isRecorder"
          :selected-date="selectedDate"
          @add-data="addTranscriptData"
          @update-data="updateTranscriptData"
          @delete-data="deleteTranscriptData"
          @i-am-recorder="toggleRecorder"
          @date-change="onDateChange"
        />
      </div>
    </div>

    <!-- 遮罩層（窄螢幕） -->
    <div v-if="isMobile && showTranscript" class="bg-opacity-50 fixed inset-0 z-40 bg-black" @click="hideTranscript"></div>

    <JitsiAudioSettings
      v-if="showAudioSettings"
      v-model:transcription-language="transcriptionLanguage"
      :audio-devices="audioDevices"
      :selected-audio-device-id="selectedAudioDeviceId"
      :is-testing-audio="isTestingAudio"
      :audio-levels="audioLevels"
      @close="hideAudioSettings"
      @select-device="selectAudioDevice"
      @toggle-test="isTestingAudio ? stopAudioTest() : testAudioDevice()"
      @save="saveAudioSettings"
    />

    <JitsiMeetingControls
      :is-mobile="isMobile"
      :can-use-meeting-features="canUseMeetingFeatures"
      :transcription-language="transcriptionLanguage"
      :transcription-language-label="transcriptionLanguageLabel"
      :is-starting-audio="isStartingAudio"
      :is-recording-audio="isRecordingAudio"
      :record-button-title="recordButtonTitle"
      :recording-time-left="recordingTimeLeft"
      :is-transcripting="isTranscripting"
      :capture-list-text="captureListText"
      :capture-sync-lost="captureSyncLost"
      :queued-audio-count="audioQueue.length"
      :can-toggle-transcript="Boolean(authUserData.uid)"
      :show-transcript="showTranscript"
      @toggle-audio-settings="toggleAudioSettings"
      @toggle-audio-recording="toggleAudioRecording"
      @toggle-transcript="toggleTranscript"
    />

    <!-- 加入後提示橫幅 -->
    <div v-if="hasJoined && !videoProvider && showJitsiTipBanner" class="fixed top-4 left-1/2 z-[9999] max-w-[92vw] -translate-x-1/2 md:max-w-2xl" role="status" aria-live="polite">
      <div class="flex items-start space-x-3 rounded-lg border border-yellow-300 bg-yellow-50 px-4 py-3 text-yellow-900 shadow-sm">
        <div class="flex-1 text-sm leading-relaxed">
          {{ $t('jitsi.tipBanner.message') }}
        </div>
        <button @click="dismissJitsiTipBanner" class="ml-2 text-yellow-900/70 transition-colors hover:text-yellow-900" :title="$t('jitsi.tipBanner.dismiss')" aria-label="close">
          <UiIconWrapper name="x" :size="18" />
        </button>
      </div>
    </div>

    <JitsiLeaveConfirmation v-if="showLeaveConfirm" @stay="stayInMeeting" @leave="confirmLeaveMeeting" />
  </div>
</template>

<script>
import JitsiTranscriptPanel from '../components/jitsi/JitsiTranscriptPanel.vue'
import UiIconWrapper from '../components/ui/UiIconWrapper.vue'
import JitsiAudioSettings from '../components/jitsi/JitsiAudioSettings.vue'
import JitsiMeetingControls from '../components/jitsi/JitsiMeetingControls.vue'
import JitsiLeaveConfirmation from '../components/jitsi/JitsiLeaveConfirmation.vue'
import { markRaw } from 'vue'
import { useI18n } from 'vue-i18n'
import { supportedLocales } from '../i18n'
import { hasPermission } from '../client/auth-session'
import { audioRecordingMethods } from './JitsiViewAudioRecording'
import { meetingMethods } from './JitsiViewMeetingConnection'

// SSR 保護：此模組頂層不存取瀏覽器 API
export default {
  name: 'JitsiView',
  components: { JitsiTranscriptPanel, UiIconWrapper, JitsiAudioSettings, JitsiMeetingControls, JitsiLeaveConfirmation },

  props: {
    videoProvider: { type: Object, default: null },
    authSession: { type: Object, required: false, default: null },
    // session 是否已於瀏覽器端載入完成（App.vue 提供）；SSR 與首次 hydration 一律 false。
    authReady: { type: Boolean, required: false, default: false },
  },

  // show-login：請 App.vue 打開登入 modal（不跳轉頁面，OAuth 回跳後仍留在 /online-meeting）
  emits: ['show-login'],

  setup() {
    const { t, locale } = useI18n()
    return { t, locale }
  },

  data() {
    return {
      // WebSocket 連線（瀏覽器端 mounted 後才建立）
      ws: null,
      // 初始快照尚未同步時暫存的寫入訊息，收到 init 後一次送出
      wsPendingMessages: [],
      wsReady: false,
      wsInitTimer: null,
      wsRetryTimer: null,
      wsRetryAttempt: 0,
      // 轉錄中名單：只以 DO 的 init／capture_list 為準，不從 recording_synced 反推
      capturers: [],
      // WebSocket 意外斷線：名單已失去即時性，畫面要明說「無法同步」，不能把最後一份快照當即時資訊
      captureSyncLost: false,
      // 本機是否已向 DO 宣告「我在錄」。session 層級：第一輪成功啟動後設 true、真正停止才設 false，
      // 每 30 秒換段不動它，名單才不會每 30 秒閃一下
      captureAnnounced: false,
      // 今日日期（created 設定後固定不變），用於判斷是否為歷史日期
      realToday: '',

      isRecorder: false,
      isTranscripting: false,
      // SSR 與首次 hydration 都維持桌面版，mounted 後才量測實際 viewport。
      isMobile: false,
      joinMeetingName: '',
      today: '',
      selectedDate: '',
      meetingData: { recordingStartTime: null, recordingSpeaker: null },
      transcriptData: {},

      appId: 'vpaas-magic-cookie-7c142b7a730e4478878703f86c03d5a1',
      room: 'vtaiwan',
      joinController: null,
      joinError: '',
      jitsiStartupTimer: null,
      closeVideo: null,
      handRaiseSound: null,
      jitsiApi: null,
      hasJoined: false,
      jitsiDomain: '8x8.vc',

      // 返回鍵守衛：會議中 history 最上層是否墊著一筆哨兵 entry
      backGuardArmed: false,
      // 我們自己呼叫 history.back() 收掉哨兵時，略過隨後那一次 popstate
      ignoreNextPop: false,
      showLeaveConfirm: false,
      leaveFallbackTimer: null,

      showTranscript: false,
      // SSR 安全：drawerWidth 初值用常數，mounted 後再讀 window
      drawerWidth: 320,
      isDragging: false,
      dragStartX: 0,
      dragStartWidth: 0,

      transcriptCache: {
        currentSpeaker: null,
        currentSpeakerId: null,
        currentText: '',
        lastMessageId: null,
        debounceTimer: null,
        maxWaitTime: 3000,
        debounceDelay: 1500,
      },

      isRecordingAudio: false,
      isStartingAudio: false,
      audioRecordingActive: false,
      audioRecordingGeneration: 0,
      audioRecordingFinished: null,
      resolveAudioRecording: null,
      audioMediaRecorder: null,
      audioStream: null,
      audioChunks: [],
      audioRecordingTimer: null,
      maxRecordingTime: 30 * 1000,
      recordingTimeLeft: 0,
      countdownInterval: null,
      // 同源相對路徑，取代舊的外部 worker 網域
      transcriptionApiUrl: '/api/transcription/',
      isPageVisible: true,

      audioQueue: [],
      isProcessingQueue: false,

      showAudioSettings: false,
      audioDevices: [],
      selectedAudioDeviceId: '',
      isTestingAudio: false,
      testAudioStream: null,
      audioLevels: [],
      audioAnalyser: null,
      audioContext: null,
      audioSource: null,
      levelUpdateInterval: null,

      transcriptionLanguage: 'zh-TW',

      // localStorage 的偏好在 hydration 後才讀取，確保首屏 DOM 與 SSR 一致。
      showJitsiTipBanner: true,
      // 每次造訪只自動彈出一次登入 modal；使用者關掉後不再打擾（登出也不重彈）。
      hasPromptedLogin: false,
    }
  },

  computed: {
    // 錄音按鈕 tooltip：錄音中顯示剩餘秒數，轉錄中另註明音檔會排隊
    recordButtonTitle() {
      if (!this.isRecordingAudio) return this.t('jitsi.startRecording')
      const stop = this.t('jitsi.stopRecording', { seconds: this.recordingTimeLeft })
      return this.isTranscripting ? `${stop} - ${this.t('jitsi.transcribingQueued')}` : stop
    },
    canUseMeetingFeatures() {
      return hasPermission(this.authSession, 'meeting.join')
    },
    authUserData() {
      if (!this.canUseMeetingFeatures) return {}
      const user = this.authSession?.user
      if (!user) return {}
      return {
        uid: user.id,
        name: user.name,
        email: user.email,
        photoURL: user.image,
        isAdmin: this.authSession.permissions.includes('meeting.moderate'),
      }
    },
    fullRoomName() {
      return `${this.appId}/${this.room}`
    },
    transcriptionLanguageLabel() {
      const found = supportedLocales.find(l => l.code === this.transcriptionLanguage)
      return found ? `${(found.code || '').replace(/-.+$/, '').toUpperCase()}` : '🌐'
    },
    transcriptionLanguageFlag() {
      const found = supportedLocales.find(l => l.code === this.transcriptionLanguage)
      return found ? found.flag : '🌐'
    },
    // 名單文字：斷線時顯示「無法同步」；沒人在錄回空字串（不渲染）。名字缺失以「未知說話者」補
    captureListText() {
      if (this.captureSyncLost) return this.t('jitsi.captureUnavailable')
      if (this.capturers.length === 0) return ''
      const names = this.capturers.map(c => c.name || this.t('jitsi.unknownSpeaker')).join(this.t('jitsi.capturingListSeparator'))
      return this.t('jitsi.capturingList', { names })
    },
    // 判斷是否正在查看歷史日期（非今日）
    isHistoricalDate() {
      return this.today !== this.realToday
    },
  },

  // created() 不呼叫任何瀏覽器 API；日期計算為純 JS，安全
  created() {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    this.today = `${year}${month}${day}`
    this.realToday = this.today
    this.selectedDate = `${year}-${month}-${day}`
  },

  mounted() {
    // 瀏覽器端初始化：設定 drawerWidth、連接會議資料流、設定計時器
    this.drawerWidth = Math.min(window.innerWidth * 0.9, 400)
    this.updateViewportState()
    if (!this.videoProvider) this.loadJitsiTipBanner()
    this.joinMeetingName = this.authUserData.name || 'Guest'

    window.addEventListener('resize', this.handleResize)
    window.addEventListener('popstate', this.handlePopState)
    if (this.videoProvider) window.addEventListener('pagehide', this.closeHandRaiseSound)

    // 連線到會議資料流（今日 → WebSocket；歷史 → REST）
    this.connectToMeeting()
    this.loadTranscriptionLanguage()

    // 監聽 vue-i18n locale 變化，自動跟隨（若使用者未手動設定）
    this.$watch(
      () => this.locale,
      newLocale => {
        const saved = localStorage.getItem('vtaiwan_transcription_language')
        if (!saved) this.transcriptionLanguage = newLocale
      }
    )

    if (this.canUseMeetingFeatures) {
      this.loadAudioDevices()
      this.loadAudioSettings()
    }
    navigator.mediaDevices.addEventListener('devicechange', this.handleDeviceChange)
    document.addEventListener('visibilitychange', this.handleVisibilityChange)
  },

  beforeUnmount() {
    this.closeVideo?.()
    this.joinController?.abort()
    this.joinController = null
    this.closeHandRaiseSound()
    this.clearJitsiStartupTimer()
    if (this.leaveFallbackTimer) clearTimeout(this.leaveFallbackTimer)
    if (this.jitsiApi) {
      this.jitsiApi.dispose()
      this.jitsiApi = null
    }
    this.disconnectWs()
    this.clearTranscriptCache()
    this.cleanupAudioRecording()
    this.stopQueueProcessing()
    this.clearAudioQueue()
    this.stopAudioTest()
    document.removeEventListener('mousemove', this.onDrag)
    document.removeEventListener('mouseup', this.stopDragging)
    document.removeEventListener('touchmove', this.onDrag)
    document.removeEventListener('touchend', this.stopDragging)
    window.removeEventListener('resize', this.handleResize)
    window.removeEventListener('popstate', this.handlePopState)
    window.removeEventListener('pagehide', this.closeHandRaiseSound)
    navigator.mediaDevices.removeEventListener('devicechange', this.handleDeviceChange)
    document.removeEventListener('visibilitychange', this.handleVisibilityChange)
  },

  watch: {
    audioRecordingActive: {
      flush: 'sync',
      handler(active, _previous, onCleanup) {
        if (!active || !this.videoProvider?.watchEnd) return
        onCleanup(this.videoProvider.watchEnd(performance.now(), () => void this.stopAudioRecording()))
      },
    },
    // 未登入者一進視訊頁就自動彈出登入 modal，不必自己點右上角登入鍵。
    // 只看 authReady：SSR 與首次 hydration 時 authReady 為 false，不會在伺服器端觸發 emit，
    // 避免 modal 進入 SSR HTML 造成 hydration mismatch。immediate 讓 client 端路由切換進來
    //（session 早已載入完成）也會觸發。
    authReady: {
      immediate: true,
      handler(ready) {
        if (!ready || this.authSession || this.hasPromptedLogin) return
        this.hasPromptedLogin = true
        this.requestLogin()
      },
    },
    authSession: {
      handler(session, previous) {
        if (this.videoProvider && (!this.canUseMeetingFeatures || session?.user?.id !== previous?.user?.id)) {
          this.joinController?.abort()
          if (this.hasJoined) this.handleMeetingLeft()
        }
        this.isRecorder = this.meetingData.recorder == this.authUserData.uid
        this.joinMeetingName = this.authUserData.name || 'Guest'
        if (this.canUseMeetingFeatures) {
          void this.loadAudioDevices()
          this.loadAudioSettings()
        } else {
          this.stopAudioTest()
          this.cleanupAudioRecording()
          this.stopQueueProcessing()
          this.clearAudioQueue()
        }
      },
    },
  },

  methods: {
    ...meetingMethods,
    ...audioRecordingMethods,

    dismissJitsiTipBanner() {
      this.showJitsiTipBanner = false
      try {
        localStorage.setItem('vtaiwan_jitsi_tip_dismissed', '1')
      } catch {
        // localStorage 不可用時忽略
      }
    },

    loadJitsiTipBanner() {
      try {
        this.showJitsiTipBanner = localStorage.getItem('vtaiwan_jitsi_tip_dismissed') !== '1'
      } catch {
        // localStorage 不可用時維持顯示提示。
      }
    },

    loadJitsiExternalAPI(signal) {
      signal.throwIfAborted()
      if (window.JitsiMeetExternalAPI) return Promise.resolve()
      return new Promise((resolve, reject) => {
        const script = document.createElement('script')
        const finish = () => {
          signal.removeEventListener('abort', finish)
          script.onload = script.onerror = null
          script.remove()
          if (!signal.aborted && window.JitsiMeetExternalAPI) resolve()
          else reject(new Error('Jitsi External API unavailable'))
        }
        script.src = `https://${this.jitsiDomain}/${this.appId}/external_api.js`
        script.async = true
        script.onload = finish
        script.onerror = finish
        signal.addEventListener('abort', finish, { once: true })
        document.head.appendChild(script)
      })
    },

    requestLogin() {
      this.$emit('show-login')
    },

    async joinMeeting(recovery) {
      if (this.joinController || this.hasJoined) return
      this.joinError = ''
      if (!this.canUseMeetingFeatures) {
        // 未登入直接開登入 modal；已登入但無會議權限則保留在加入畫面。
        if (!this.authSession) this.requestLogin()
        else this.joinError = 'jitsi.noPermission'
        return
      }

      const controller = new AbortController()
      this.joinController = controller
      const { signal } = controller
      const cancelJoin = () => controller.abort()
      const timeout = setTimeout(cancelJoin, recovery ? Math.min(15000, Math.max(0, recovery.deadline - Date.now())) : 15000)
      if (this.videoProvider) window.addEventListener('pagehide', cancelJoin)
      // 只在手動加入的點擊手勢中啟用音效；自動重入沿用原本的音訊。
      if (!recovery) this.handRaiseSound = this.videoProvider?.prepareAudio?.()
      let errorKey = 'jitsi.tokenError'
      try {
        // 每次加入皆重新簽發；不沿用上次的身分或已過期的權杖。
        const res = await fetch(this.videoProvider?.tokenEndpoint ?? '/api/jitsi-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(recovery ? { recovery: { sessionId: recovery.sessionId, peerId: recovery.peerId } } : { room: this.room }),
          signal,
        })
        signal.throwIfAborted()
        if (res.status === 401) {
          this.requestLogin()
          return
        }
        if (!res.ok) {
          if (this.videoProvider && res.status === 409) this.joinError = 'jitsi.hostRequired'
          else if (recovery && res.status === 410) this.joinError = 'jitsi.joinFailed'
          else this.joinError = res.status === 403 ? 'jitsi.noPermission' : errorKey
          return
        }
        const { token } = await res.json()
        if (typeof token !== 'string' || !token) throw new Error('Missing meeting token')
        errorKey = 'jitsi.joinFailed'
        if (this.videoProvider) {
          const onLeft = (state, attempt) => {
            if (signal.aborted) return
            controller.abort()
            if (this.joinController === controller) this.joinController = null
            if (state === 'failed' && attempt && !recovery && this.canUseMeetingFeatures) {
              // 原連線已由 SDK 介面清理。保留返回鍵守衛，重新走一次完整入會授權。
              this.closeVideo = null
              this.hasJoined = false
              void this.joinMeeting(attempt)
              return
            }
            this.handleMeetingLeft()
            if (state === 'failed' || state === 'rejected') this.joinError = 'jitsi.joinFailed'
          }
          const close = await this.videoProvider.connect(this.$refs.jitsiContainer, token, signal, onLeft, this.handRaiseSound, recovery)
          signal.throwIfAborted()
          this.closeVideo = close
        } else {
          await this.loadJitsiExternalAPI(signal)
          signal.throwIfAborted()
          this.initializeJitsiMeet(token)
        }
        this.hasJoined = true
        this.armBackGuard()
      } catch {
        if (this.joinController === controller) {
          this.handleMeetingLeft()
          this.joinError = errorKey
        }
      } finally {
        clearTimeout(timeout)
        window.removeEventListener('pagehide', cancelJoin)
        if (this.joinController === controller) {
          this.joinController = null
          if (!this.hasJoined) {
            if (this.backGuardArmed) this.handleMeetingLeft()
            else this.closeHandRaiseSound()
          }
        }
      }
    },

    closeHandRaiseSound() {
      this.handRaiseSound?.close()
      this.handRaiseSound = null
    },

    clearJitsiStartupTimer() {
      clearTimeout(this.jitsiStartupTimer)
      this.jitsiStartupTimer = null
    },

    initializeJitsiMeet(token) {
      const options = {
        roomName: this.fullRoomName,
        parentNode: this.$refs.jitsiContainer,
        jwt: token,
        lang: 'en',
        width: '100%',
        height: '100%',
        configOverwrite: {
          disableDeepLinking: true,
          startWithAudioMuted: true,
          startWithVideoMuted: true,
          prejoinPageEnabled: false,
          // 工具列常駐：Jitsi 預設 4 秒自動隱藏，手機上得先點一下畫面才叫得出來
          toolbarConfig: { alwaysVisible: true },
          analytics: { disabled: true },
          disableThirdPartyRequests: true,
          transcription: {
            enabled: false,
            useAppLanguage: false,
            preferredLanguage: 'en-US',
          },
          // Breakout Rooms：由參與者面板進入；按鈕預設顯示
          breakoutRooms: {
            hideAddRoomButton: false,
            hideAutoAssignButton: false,
            hideJoinRoomButton: false,
          },
          // toolbarButtons 已取代舊的 interfaceConfig.TOOLBAR_BUTTONS
          toolbarButtons: [
            'microphone',
            'camera',
            'closedcaptions',
            'desktop',
            'embedmeeting',
            'fullscreen',
            'fodeviceselection',
            'hangup',
            'profile',
            'chat',
            'livestreaming',
            'etherpad',
            'sharedvideo',
            'settings',
            'raisehand',
            'videoquality',
            'filmstrip',
            'participants-pane', // Breakout Rooms 入口
            'invite',
            'feedback',
            'stats',
            'shortcuts',
            'tileview',
            'videobackgroundblur',
            'download',
            'help',
            'mute-everyone',
            'security',
          ],
        },
        interfaceConfigOverwrite: {
          SHOW_JITSI_WATERMARK: false,
          SHOW_WATERMARK_FOR_GUESTS: false,
          DEFAULT_BACKGROUND: '#474747',
          MOBILE_APP_PROMO: false,
          LANG_DETECTION: false,
          DEFAULT_LANGUAGE: 'en-US',
        },
      }
      const api = markRaw(new window.JitsiMeetExternalAPI(this.jitsiDomain, options))
      this.jitsiApi = api
      // iframe 的 load 也可能代表 502 錯誤頁；等 Jitsi 回應，但不限制候會室等待時間。
      const startupFailed = () => {
        this.handleMeetingLeft()
        this.joinError = 'jitsi.joinFailed'
      }
      this.jitsiStartupTimer = setTimeout(startupFailed, 30000)
      api.addListener('browserSupport', this.clearJitsiStartupTimer)
      api.addListener('videoConferenceJoined', this.clearJitsiStartupTimer)
      api.addListener('errorOccurred', ({ error, isFatal }) => {
        if ((error?.isFatal ?? isFatal) && this.jitsiStartupTimer !== null) startupFailed()
      })
      api.addListener('transcriptionChunkReceived', event => {
        if (event.data) {
          const { language, participant, stable, messageID } = event.data
          if (stable && this.isRecorder) {
            this.handleTranscriptChunk({
              messageId: messageID,
              speakerId: participant.id,
              speakerName: participant.name,
              text: stable,
              language,
            })
          }
        }
      })
      api.addListener('videoConferenceLeft', this.handleMeetingLeft)
      api.addListener('readyToClose', this.handleMeetingLeft)
    },

    handleMeetingLeft() {
      if (this.closeVideo) {
        this.closeVideo()
        this.closeVideo = null
      }
      this.closeHandRaiseSound()
      this.clearJitsiStartupTimer()
      if (this.leaveFallbackTimer) {
        clearTimeout(this.leaveFallbackTimer)
        this.leaveFallbackTimer = null
      }
      if (this.jitsiApi) {
        this.jitsiApi.removeListener('videoConferenceLeft', this.handleMeetingLeft)
        this.jitsiApi.removeListener('readyToClose', this.handleMeetingLeft)
        this.jitsiApi.dispose()
        this.jitsiApi = null
      }
      if (this.$refs.jitsiContainer) this.$refs.jitsiContainer.innerHTML = ''
      this.hasJoined = false
      this.showLeaveConfirm = false
      this.disarmBackGuard()
    },

    // ── 返回鍵守衛──────────────────────────────────────────────
    // Jitsi 在 iframe 內開面板／選單時不會 pushState，history 裡沒有「可以退一步」的 entry，
    // Android 返回鍵因此直接離開頁面、會議瞬間中斷。做法：加入會議時墊一筆同網址的哨兵 entry，
    // 返回鍵消耗掉的是哨兵而不是頁面本身，我們趁機跳出確認框。
    // 只在瀏覽器端被呼叫（joinMeeting／popstate／Jitsi 事件），SSR 不會執行到。
    armBackGuard() {
      if (this.backGuardArmed) return
      // 展開既有 state：vue-router 把 position 等欄位存在 history.state，它的 popstate 處理
      // 遇到空 state 會把該筆當外來 entry 整個 replace 掉。
      window.history.pushState({ ...window.history.state, vtJitsiBackGuard: true }, '', window.location.href)
      this.backGuardArmed = true
    },

    // 會議結束（掛斷／確認離開）時把哨兵收掉，否則之後要多按一次「沒反應」的返回鍵
    disarmBackGuard() {
      if (!this.backGuardArmed) return
      this.backGuardArmed = false
      if (window.history.state && window.history.state.vtJitsiBackGuard) {
        this.ignoreNextPop = true
        window.history.back()
      }
    },

    handlePopState() {
      if (this.ignoreNextPop) {
        this.ignoreNextPop = false
        return
      }
      if (!this.backGuardArmed) return
      // 哨兵剛被返回鍵消耗掉：立刻補回去（連按兩下也逃不出去），再問使用者
      this.backGuardArmed = false
      this.armBackGuard()
      this.showLeaveConfirm = true
    },

    stayInMeeting() {
      this.showLeaveConfirm = false
    },

    // 確認離開＝掛斷並回到加入畫面。Jitsi iframe 的離會事件可能未回傳，
    // 因此保留短暫的本頁備援清理；不自行 history.go(-2)，避免直接開會議頁時退不回去。
    confirmLeaveMeeting() {
      this.joinController?.abort()
      this.joinController = null
      this.showLeaveConfirm = false
      if (this.jitsiApi) {
        try {
          this.jitsiApi.executeCommand('hangup')
          // 事件若同步抵達，handleMeetingLeft 已完成清理，不再排第二次清理。
          if (this.jitsiApi) this.leaveFallbackTimer = setTimeout(() => this.handleMeetingLeft(), 1000)
        } catch (error) {
          console.error('Failed to hang up Jitsi meeting:', error)
          this.handleMeetingLeft()
        }
      } else {
        this.handleMeetingLeft()
      }
    },

    toggleRecorder() {
      this.isRecorder = !this.isRecorder
      if (this.isRecorder) {
        this.meetingData.recorder = this.authUserData.uid
      } else {
        this.meetingData.recorder = ''
      }
      this.updateMeetingData()
    },

    toggleTranscript() {
      this.showTranscript = !this.showTranscript
    },
    hideTranscript() {
      this.showTranscript = false
    },

    addTranscriptData(newEntry) {
      this.transcriptData[newEntry.timestamp] = newEntry
      this.saveTranscriptEntry(newEntry)
    },

    updateTranscriptData(updatedData) {
      this.transcriptData[updatedData.timestamp] = updatedData
      this.saveTranscriptEntry(updatedData)
    },

    deleteTranscriptData(timestamp) {
      delete this.transcriptData[timestamp]
      this.deleteTranscriptEntry(timestamp)
    },

    handleResize() {
      this.updateViewportState()
      if (!this.isMobile && this.showTranscript) this.$forceUpdate()
    },

    updateViewportState() {
      this.isMobile = window.innerWidth < 768
    },

    startDragging(event) {
      this.isDragging = true
      this.dragStartX = event.type === 'mousedown' ? event.clientX : event.touches[0].clientX
      this.dragStartWidth = this.drawerWidth
      if (event.type === 'mousedown') {
        document.addEventListener('mousemove', this.onDrag)
        document.addEventListener('mouseup', this.stopDragging)
      } else {
        document.addEventListener('touchmove', this.onDrag)
        document.addEventListener('touchend', this.stopDragging)
      }
      event.preventDefault()
    },

    onDrag(event) {
      if (!this.isDragging) return
      const currentX = event.type === 'mousemove' ? event.clientX : event.touches[0].clientX
      const deltaX = this.dragStartX - currentX
      this.drawerWidth = Math.max(300, Math.min(window.innerWidth * 0.8, this.dragStartWidth + deltaX))
    },

    stopDragging() {
      this.isDragging = false
      this.removeDragListeners()
    },

    removeDragListeners() {
      document.removeEventListener('mousemove', this.onDrag)
      document.removeEventListener('mouseup', this.stopDragging)
      document.removeEventListener('touchmove', this.onDrag)
      document.removeEventListener('touchend', this.stopDragging)
    },

    handleTranscriptChunk({ messageId, speakerId, speakerName, text }) {
      const isSameSpeaker = this.transcriptCache.currentSpeakerId === speakerId
      if (isSameSpeaker && this.isTextExtension(this.transcriptCache.currentText, text)) {
        this.transcriptCache.currentText = text
        this.transcriptCache.lastMessageId = messageId
        this.resetTranscriptTimer()
      } else {
        this.commitTranscriptCache()
        this.startNewTranscriptCache(speakerId, speakerName, text, messageId)
      }
    },

    isTextExtension(oldText, newText) {
      if (!oldText) return true
      if (newText.length <= oldText.length) return false
      return newText.trim().toLowerCase().startsWith(oldText.trim().toLowerCase())
    },

    startNewTranscriptCache(speakerId, speakerName, text, messageId) {
      this.transcriptCache.currentSpeaker = speakerName
      this.transcriptCache.currentSpeakerId = speakerId
      this.transcriptCache.currentText = text
      this.transcriptCache.lastMessageId = messageId
      this.resetTranscriptTimer()
    },

    resetTranscriptTimer() {
      if (this.transcriptCache.debounceTimer) clearTimeout(this.transcriptCache.debounceTimer)
      this.transcriptCache.debounceTimer = setTimeout(() => {
        this.commitTranscriptCache()
      }, this.transcriptCache.debounceDelay)
    },

    commitTranscriptCache() {
      if (!this.transcriptCache.currentText || !this.transcriptCache.currentSpeaker) return
      this.addTranscriptData({
        id: this.transcriptCache.lastMessageId,
        timestamp: Date.now(),
        speaker: this.transcriptCache.currentSpeaker,
        text: this.transcriptCache.currentText.trim(),
      })
      this.clearTranscriptCache()
    },

    clearTranscriptCache() {
      if (this.transcriptCache.debounceTimer) clearTimeout(this.transcriptCache.debounceTimer)
      this.transcriptCache = {
        ...this.transcriptCache,
        currentSpeaker: null,
        currentSpeakerId: null,
        currentText: '',
        lastMessageId: null,
        debounceTimer: null,
      }
    },

    async loadAudioDevices() {
      if (!this.canUseMeetingFeatures) {
        this.audioDevices = []
        return
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        stream.getTracks().forEach(t => t.stop())
        const devices = await navigator.mediaDevices.enumerateDevices()
        this.audioDevices = devices.filter(d => d.kind === 'audioinput')
      } catch {
        this.audioDevices = []
      }
    },

    loadAudioSettings() {
      try {
        const savedDeviceId = localStorage.getItem('vtaiwan_selected_audio_device')
        if (savedDeviceId) this.selectedAudioDeviceId = savedDeviceId
      } catch {
        /* ignore */
      }
    },

    saveAudioSettings() {
      try {
        localStorage.setItem('vtaiwan_selected_audio_device', this.selectedAudioDeviceId)
        localStorage.setItem('vtaiwan_transcription_language', this.transcriptionLanguage)
        this.hideAudioSettings()
      } catch {
        /* ignore */
      }
    },

    loadTranscriptionLanguage() {
      try {
        const saved = localStorage.getItem('vtaiwan_transcription_language')
        this.transcriptionLanguage = saved || this.locale
      } catch {
        this.transcriptionLanguage = this.locale
      }
    },

    selectAudioDevice(deviceId) {
      this.selectedAudioDeviceId = deviceId
    },

    async testAudioDevice() {
      if (!this.canUseMeetingFeatures) return
      if (!this.selectedAudioDeviceId) return
      try {
        this.isTestingAudio = true
        this.audioLevels = Array(20).fill(0)
        this.testAudioStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            deviceId: { exact: this.selectedAudioDeviceId },
            echoCancellation: true,
            noiseSuppression: true,
          },
        })
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)()
        if (this.audioContext.state === 'suspended') await this.audioContext.resume()
        this.audioSource = this.audioContext.createMediaStreamSource(this.testAudioStream)
        this.audioAnalyser = this.audioContext.createAnalyser()
        this.audioAnalyser.fftSize = 256
        this.audioAnalyser.smoothingTimeConstant = 0.8
        this.audioSource.connect(this.audioAnalyser)
        this.audioAnalyser.connect(this.audioContext.destination)
        this.startAudioLevelMonitoring()
      } catch (error) {
        console.error('❌ 音訊測試失敗:', error)
        this.isTestingAudio = false
        alert(this.t('jitsi.audioTestError'))
      }
    },

    startAudioLevelMonitoring() {
      const bufferLength = this.audioAnalyser.frequencyBinCount
      const dataArray = new Uint8Array(bufferLength)
      const updateLevels = () => {
        if (!this.isTestingAudio) return
        this.audioAnalyser.getByteTimeDomainData(dataArray)
        let sum = 0
        for (let i = 0; i < bufferLength; i++) {
          const v = (dataArray[i] - 128) / 128
          sum += v * v
        }
        const rms = Math.sqrt(sum / bufferLength)
        const normalizedLevel = Math.min(1, rms * 3)
        this.audioLevels = this.audioLevels.map((level, index) => {
          const wave = Math.sin(Date.now() * 0.005 + index * 0.2) * 0.05
          const newLevel = Math.max(0, Math.min(1, normalizedLevel + wave + normalizedLevel * 0.3))
          return level * 0.8 + newLevel * 0.2
        })
        this.levelUpdateInterval = requestAnimationFrame(updateLevels)
      }
      updateLevels()
    },

    stopAudioTest() {
      this.isTestingAudio = false
      if (this.levelUpdateInterval) {
        cancelAnimationFrame(this.levelUpdateInterval)
        this.levelUpdateInterval = null
      }
      if (this.audioSource) {
        this.audioSource.disconnect()
        this.audioSource = null
      }
      this.audioAnalyser = null
      if (this.audioContext) {
        this.audioContext.close()
        this.audioContext = null
      }
      if (this.testAudioStream) {
        this.testAudioStream.getTracks().forEach(t => t.stop())
        this.testAudioStream = null
      }
      this.audioLevels = []
    },

    toggleAudioSettings() {
      if (!this.canUseMeetingFeatures) return
      this.showAudioSettings = !this.showAudioSettings
      if (this.showAudioSettings) this.loadAudioDevices()
    },

    hideAudioSettings() {
      this.showAudioSettings = false
      this.stopAudioTest()
    },

    handleDeviceChange() {
      if (!this.canUseMeetingFeatures) return
      this.loadAudioDevices()
    },
  },
}
</script>

<style scoped>
/* Jitsi external API 會在 iframe 上寫 inline 寬高，需 !important 才能讓它填滿容器 */
:deep(iframe) {
  width: 100% !important;
  height: 100% !important;
  border: none;
}

.cursor-col-resize {
  cursor: col-resize;
}

.shadow-xl {
  box-shadow:
    -10px 0 25px -3px rgba(0, 0, 0, 0.1),
    -4px 0 10px -2px rgba(0, 0, 0, 0.05);
}
</style>
