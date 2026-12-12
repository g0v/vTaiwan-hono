<template>
  <!-- 浮動按鈕組：bottom-28 讓三顆按鈕整組避開貼齊螢幕底部的 Jitsi 工具列（右側紅色掛斷鍵） -->
  <div class="fixed right-6 bottom-28 z-50 flex flex-col space-y-3">
    <div class="relative">
      <button
        v-if="isMobile && canUseMeetingFeatures"
        @click="emit('toggle-audio-settings')"
        class="flex items-center justify-center rounded-full border border-gray-300 bg-white p-4 text-gray-600 shadow-lg transition-all duration-300 hover:scale-105 hover:bg-gray-50 hover:text-gray-800"
        :title="$t('transcript.audioSettings')"
      >
        <GeneralIconWrapper name="settings" :size="24" />
        <div
          v-if="isMobile"
          class="absolute top-10 -right-1 z-15 flex h-5 w-5 items-center justify-center rounded-full bg-white text-sm shadow-xs"
          :title="t('jitsi.transcriptionLanguage', { lang: transcriptionLanguage })"
        >
          {{ transcriptionLanguageLabel }}
        </div>
      </button>
    </div>

    <div class="relative">
      <button
        v-if="canUseMeetingFeatures"
        @click="emit('toggle-audio-recording')"
        :disabled="isStartingAudio"
        :class="[
          'relative rounded-full p-4 shadow-lg transition-all duration-300',
          isRecordingAudio ? 'animate-pulse bg-red-500 text-white hover:bg-red-600' : 'bg-purple-500 text-white hover:bg-purple-600',
        ]"
        :title="recordButtonTitle"
      >
        <GeneralIconWrapper :name="isRecordingAudio ? 'square' : 'mic'" :size="24" />
        <div v-if="isRecordingAudio" class="absolute -top-2 -left-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-red-500 bg-white text-xs font-bold text-red-500">
          {{ recordingTimeLeft }}
        </div>
        <div
          v-if="isTranscripting"
          class="absolute right-2 -bottom-2 flex h-6 w-36 -translate-x-1/2 transform items-center justify-center rounded-full border-2 border-red-500 bg-white text-xs font-bold text-red-500"
        >
          {{ t('jitsi.transcribing') }}
        </div>
      </button>

      <!--
        轉錄中名單與待處理音檔數是兩種獨立資訊，各自顯示、互不遮蔽。
        放在按鈕左側而非底部：多人或長名字可換行，不會蓋到按鈕本身，手機也讀得到。
      -->
      <div class="pointer-events-none absolute top-1/2 right-full mr-3 flex w-max max-w-vt-capture-list-max -translate-y-1/2 flex-col items-end gap-1">
        <div
          v-if="captureListText"
          :class="[
            'rounded-2xl border-2 bg-white px-3 py-1 text-right text-xs font-bold break-words whitespace-normal',
            captureSyncLost ? 'border-gray-400 text-gray-500' : 'border-red-500 text-red-500',
          ]"
        >
          {{ captureListText }}
        </div>
        <div v-if="queuedAudioCount > 0" class="rounded-full border-2 border-blue-500 bg-blue-500 px-3 py-1 text-xs font-bold whitespace-nowrap text-white">
          📋 {{ t('jitsi.queueStatus', { count: queuedAudioCount }) }}
        </div>
      </div>

      <button
        v-if="!isMobile && canUseMeetingFeatures"
        @click="emit('toggle-audio-settings')"
        class="audio-settings-button absolute -top-1 -right-1 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-500 shadow-lg transition-all duration-200 hover:scale-110 hover:bg-gray-50 hover:text-gray-700"
        :title="$t('transcript.audioSettings')"
      >
        <GeneralIconWrapper name="settings" :size="14" />
        <div
          v-if="!isMobile"
          class="absolute top-4 -right-1 z-15 flex h-5 w-5 items-center justify-center rounded-full bg-white text-sm shadow-xs"
          :title="t('jitsi.transcriptionLanguage', { lang: transcriptionLanguage })"
        >
          {{ transcriptionLanguageLabel }}
        </div>
      </button>
    </div>

    <button
      v-if="canToggleTranscript"
      @click="emit('toggle-transcript')"
      :class="[
        'rounded-full p-4 shadow-lg transition-all duration-300',
        showTranscript ? 'bg-democratic-red text-white hover:bg-democratic-red/90' : 'bg-jade-green text-white hover:bg-jade-green/90',
      ]"
      :title="showTranscript ? $t('transcript.hideTranscript') : $t('transcript.showTranscript')"
    >
      <GeneralIconWrapper :name="showTranscript ? 'x' : 'file-text'" :size="24" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import GeneralIconWrapper from './GeneralIconWrapper.vue'

const { t } = useI18n()

defineProps<{
  isMobile: boolean
  canUseMeetingFeatures: boolean
  transcriptionLanguage: string
  transcriptionLanguageLabel: string
  isStartingAudio: boolean
  isRecordingAudio: boolean
  recordButtonTitle: string
  recordingTimeLeft: number
  isTranscripting: boolean
  captureListText: string
  captureSyncLost: boolean
  queuedAudioCount: number
  canToggleTranscript: boolean
  showTranscript: boolean
}>()

const emit = defineEmits<{
  'toggle-audio-settings': []
  'toggle-audio-recording': []
  'toggle-transcript': []
}>()
</script>

<style scoped>
.audio-settings-button {
  z-index: 60;
}
</style>
