<template>
  <div class="audio-settings-modal bg-opacity-50 fixed inset-0 z-[9999] flex items-center justify-center bg-black p-4" @click="emit('close')">
    <div class="mx-2 max-h-[90vh] w-[95vw] max-w-md overflow-y-auto rounded-lg bg-white shadow-xl" @click.stop>
      <div class="p-4 sm:p-1">
        <div class="mb-4 flex items-center justify-between sm:mb-1">
          <h3 class="text-lg font-bold text-gray-800 sm:text-lg">
            {{ $t('transcript.audioSettings') }}
          </h3>
          <button @click="emit('close')" class="p-1 text-gray-400 transition-colors hover:text-gray-600">
            <GeneralIconWrapper name="x" :size="20" class="sm:h-6 sm:w-6" />
          </button>
        </div>

        <!-- 音訊源選擇 -->
        <div class="mb-6">
          <label class="mb-3 block text-sm font-medium text-gray-700">
            {{ $t('transcript.selectAudioSource') }}
          </label>
          <div v-if="audioDevices.length === 0" class="mb-4 text-sm text-gray-500">
            {{ $t('transcript.loadingAudioDevices') }}
          </div>
          <div v-else class="space-y-2 sm:space-y-0">
            <div
              v-for="device in audioDevices"
              :key="device.deviceId"
              class="rounded-lg border transition-colors"
              :class="selectedAudioDeviceId === device.deviceId ? 'border-democratic-red bg-democratic-red/5' : 'border-gray-200 hover:border-gray-300'"
            >
              <div class="flex cursor-pointer items-center p-4 sm:p-1" @click="emit('select-device', device.deviceId)">
                <div class="mr-3 shrink-0">
                  <div class="flex h-4 w-4 items-center justify-center rounded-full border-2" :class="selectedAudioDeviceId === device.deviceId ? 'border-democratic-red' : 'border-gray-300'">
                    <div v-if="selectedAudioDeviceId === device.deviceId" class="h-2 w-2 rounded-full bg-democratic-red"></div>
                  </div>
                </div>
                <div class="flex-1">
                  <div class="text-sm font-medium text-gray-800">
                    {{ device.label || $t('transcript.unknownDevice') }}
                  </div>
                  <div class="text-xs text-gray-500">
                    {{ device.deviceId.length > 10 ? device.deviceId.slice(0, 10) + '...' : device.deviceId }}
                  </div>
                </div>
              </div>
              <div v-if="isTestingAudio && selectedAudioDeviceId == device.deviceId" class="px-4 pb-4 sm:px-3 sm:pb-3">
                <div class="mb-2 text-xs text-gray-600">{{ $t('transcript.audioLevel') }}</div>
                <div class="flex h-12 items-end space-x-1">
                  <div
                    v-for="(level, index) in audioLevels"
                    :key="index"
                    class="flex-1 rounded-t transition-all duration-100"
                    :style="{
                      height: Math.max(2, level * 500) + '%',
                      backgroundColor:
                        level > 0.1
                          ? `rgb(${Math.floor(34 + level * 200)}, ${Math.floor(197 + level * 58)}, ${Math.floor(94 + level * 161)})`
                          : `rgb(${Math.floor(156 + level * 50)}, ${Math.floor(163 + level * 50)}, ${Math.floor(175 + level * 50)})`,
                    }"
                  ></div>
                </div>
                <div class="mt-1 text-center text-xs text-gray-500">
                  {{ $t('transcript.speakToTest') }}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 轉錄語言選擇 -->
        <div class="mb-6">
          <label class="mb-3 block text-sm font-medium text-gray-700">
            {{ $t('transcript.selectTranscriptionLanguage') }}
          </label>
          <JitsiTranscriptLanguageSwitcher :model-value="transcriptionLanguage" @update:model-value="emit('update:transcriptionLanguage', $event)" />
        </div>

        <!-- 測試按鈕 -->
        <div class="mb-6 sm:mb-4">
          <button
            @click="emit('toggle-test')"
            :disabled="!selectedAudioDeviceId"
            class="w-full rounded-lg px-4 py-3 text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:py-2"
            :class="isTestingAudio ? 'bg-red-500 hover:bg-red-600' : 'bg-jade-green hover:bg-jade-green/90'"
          >
            <span v-if="isTestingAudio">{{ $t('transcript.stopTest') }}</span>
            <span v-else>{{ $t('transcript.testAudioDevice') }}</span>
          </button>
        </div>

        <!-- 儲存按鈕 -->
        <div class="flex space-x-3">
          <button @click="emit('save')" class="flex-1 rounded-lg bg-democratic-red px-4 py-3 text-white transition-colors hover:bg-democratic-red/90 sm:py-2">
            {{ $t('common.save') }}
          </button>
          <button @click="emit('close')" class="flex-1 rounded-lg bg-gray-300 px-4 py-3 text-gray-700 transition-colors hover:bg-gray-400 sm:py-2">
            {{ $t('common.cancel') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import GeneralIconWrapper from './GeneralIconWrapper.vue'
import JitsiTranscriptLanguageSwitcher from './JitsiTranscriptLanguageSwitcher.vue'
import type { SupportedLocale } from '../i18n'

defineProps<{
  audioDevices: MediaDeviceInfo[]
  selectedAudioDeviceId: string
  isTestingAudio: boolean
  audioLevels: number[]
  transcriptionLanguage: SupportedLocale
}>()

const emit = defineEmits<{
  close: []
  'select-device': [deviceId: string]
  'toggle-test': []
  'update:transcriptionLanguage': [language: SupportedLocale]
  save: []
}>()
</script>

<style scoped>
.shadow-xl {
  box-shadow:
    -10px 0 25px -3px rgba(0, 0, 0, 0.1),
    -4px 0 10px -2px rgba(0, 0, 0, 0.05);
}

@media (max-width: 640px) {
  .audio-settings-modal {
    padding: 0.5rem;
  }
  .audio-settings-modal .bg-white {
    border-radius: 0.75rem;
  }
}
</style>
