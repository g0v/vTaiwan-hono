<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { CreationEvent } from './AdminCivicTalkManagerTypes'
import { formatDateTime } from './AdminCivicTalkManagerDates'

const props = defineProps<{ previewEvent: CreationEvent }>()
const emit = defineEmits<{ close: [] }>()
const { t } = useI18n()
const title = computed(() => t('admin.civicTalk.events.preview.title', { type: t(`admin.civicTalk.events.type.${props.previewEvent.type}`) }))
</script>

<template>
  <div class="civic-modal-backdrop" role="presentation" @click.self="emit('close')">
    <section class="civic-modal civic-preview-modal max-w-xl" role="dialog" aria-modal="true" :aria-label="title">
      <div class="civic-section-heading">
        <div>
          <h3 class="text-vt-xl font-semibold text-vt-fg-1">{{ title }}</h3>
          <p class="mt-vt-1 text-vt-sm text-vt-fg-3">
            {{ t('admin.civicTalk.events.preview.createdBy', { author: previewEvent.authorName || t('admin.civicTalk.unknownAuthor'), time: formatDateTime(previewEvent.createdAt) }) }}
          </p>
        </div>
        <button type="button" class="civic-modal-close" :aria-label="t('common.cancel')" @click="emit('close')">×</button>
      </div>

      <div v-if="previewEvent.material" class="civic-preview-content">
        <dl>
          <div>
            <dt>{{ t('admin.civicTalk.events.preview.sourceName') }}</dt>
            <dd>{{ previewEvent.material.sourceName || t('admin.civicTalk.unknownSource') }}</dd>
          </div>
          <div>
            <dt>{{ t('admin.civicTalk.events.preview.stance') }}</dt>
            <dd>{{ t(`admin.civicTalk.stance.${previewEvent.material.stance}`) }}</dd>
          </div>
          <div>
            <dt>{{ t('admin.civicTalk.events.preview.verifiedCount') }}</dt>
            <dd>{{ previewEvent.material.verifiedCount }}</dd>
          </div>
        </dl>
        <a v-if="previewEvent.material.sourceUrl" class="civic-source-link" :href="previewEvent.material.sourceUrl" target="_blank" rel="noopener noreferrer">{{ previewEvent.material.sourceUrl }}</a>
        <p class="civic-entry__content">{{ previewEvent.material.content }}</p>
      </div>

      <div v-else-if="previewEvent.briefing" class="civic-preview-content">
        <p class="text-vt-sm text-vt-fg-3">{{ t('admin.civicTalk.events.preview.version', { version: previewEvent.briefing.version }) }}</p>
        <dl>
          <div v-if="previewEvent.briefing.consensus">
            <dt>{{ t('admin.civicTalk.events.preview.consensus') }}</dt>
            <dd>{{ previewEvent.briefing.consensus }}</dd>
          </div>
          <div v-if="previewEvent.briefing.disputes">
            <dt>{{ t('admin.civicTalk.events.preview.disputes') }}</dt>
            <dd>{{ previewEvent.briefing.disputes }}</dd>
          </div>
          <div v-if="previewEvent.briefing.positions">
            <dt>{{ t('admin.civicTalk.events.preview.positions') }}</dt>
            <dd>{{ previewEvent.briefing.positions }}</dd>
          </div>
          <div v-if="previewEvent.briefing.narrative">
            <dt>{{ t('admin.civicTalk.events.preview.narrative') }}</dt>
            <dd>{{ previewEvent.briefing.narrative }}</dd>
          </div>
          <div v-if="previewEvent.briefing.opinionPrompt">
            <dt>{{ t('admin.civicTalk.events.preview.opinionPrompt') }}</dt>
            <dd>{{ previewEvent.briefing.opinionPrompt }}</dd>
          </div>
        </dl>
      </div>

      <div v-else-if="previewEvent.opinion" class="civic-preview-content">
        <p class="civic-entry__content">{{ previewEvent.opinion.summary }}</p>
      </div>
    </section>
  </div>
</template>
