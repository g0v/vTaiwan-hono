<script setup lang="ts">
import { realtimeKitProvider } from '../client/realtimekit'
import JitsiView from './JitsiView.vue'

// SSR 只需要辨識視訊來源，避免將瀏覽器 SDK 打包進 Worker。
const provider = import.meta.env.SSR ? {} : realtimeKitProvider
</script>

<template>
  <JitsiView :video-provider="provider" />
</template>
