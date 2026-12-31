<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import UiIconWrapper from '../ui/UiIconWrapper.vue'
import type { CurrentTopic } from '../../lib/current-topics'

defineProps<{ topic: CurrentTopic }>()
const { t } = useI18n()
</script>

<template>
  <RouterLink :to="`/topic/${topic.routeName}`" class="vt-topic-card min-h-60 p-6" :aria-label="topic.title">
    <span class="vt-topic-card-arrow" aria-hidden="true">
      <UiIconWrapper name="arrow-up-right" :size="14" />
    </span>
    <div class="mb-5 flex items-start gap-4 pr-10">
      <img v-if="topic.cover" :src="topic.cover" alt="" class="vt-topic-cover-thumb object-cover" loading="lazy" referrerpolicy="no-referrer" />
      <div v-else class="vt-topic-bubble vt-topic-bubble-red vt-topic-bubble-sm" aria-hidden="true">
        <UiIconWrapper name="message-circle" :size="24" type="primary" />
      </div>
      <div class="min-w-0 flex-1">
        <h3 class="mb-2 line-clamp-2 text-lg leading-snug font-bold text-vt-gray-800">{{ topic.title }}</h3>
        <span class="vt-topic-eyebrow flex-wrap">
          <span class="vt-topic-status-dot" aria-hidden="true" />
          <span>{{ t(`topics.steps.${topic.status}`) }}</span>
        </span>
      </div>
    </div>
    <p v-if="topic.description" class="mb-5 line-clamp-3 text-sm leading-7 text-vt-gray-700">{{ topic.description }}</p>
  </RouterLink>
</template>
