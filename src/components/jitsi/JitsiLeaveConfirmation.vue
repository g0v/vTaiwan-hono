<template>
  <!-- 離開會議確認框：會議中按瀏覽器／Android 返回鍵時出現 -->
  <div
    class="fixed inset-0 z-[9999] flex items-center justify-center bg-vt-black/50 p-4"
    role="alertdialog"
    aria-modal="true"
    aria-labelledby="jitsi-leave-confirm-title"
    aria-describedby="jitsi-leave-confirm-message"
    @click.self="emit('stay')"
  >
    <div class="w-full max-w-sm rounded-vt-lg bg-vt-bg-1 p-6 shadow-vt-lg">
      <h2 id="jitsi-leave-confirm-title" class="font-sans text-vt-xl font-bold">{{ t('jitsi.leaveConfirm.title') }}</h2>
      <p id="jitsi-leave-confirm-message" class="mt-3 text-gray-600">{{ t('jitsi.leaveConfirm.message') }}</p>
      <div class="mt-6 flex flex-col gap-3 sm:flex-row-reverse">
        <button type="button" class="rounded-lg bg-jade-green px-6 py-3 text-white transition-colors hover:bg-jade-green/90" @click="emit('stay')">
          {{ t('jitsi.leaveConfirm.stay') }}
        </button>
        <button type="button" class="rounded-lg border border-democratic-red px-6 py-3 text-democratic-red transition-colors hover:bg-democratic-red/10" @click="emit('leave')">
          {{ t('jitsi.leaveConfirm.leave') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const emit = defineEmits<{
  stay: []
  leave: []
}>()
</script>
