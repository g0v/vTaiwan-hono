<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { AbuseReportTarget } from './AdminCivicTalkManagerTypes'

defineProps<{ target: AbuseReportTarget }>()
const emit = defineEmits<{ close: [] }>()
const { t } = useI18n()
</script>

<template>
  <div class="civic-modal-backdrop" role="presentation" @click.self="emit('close')">
    <section class="civic-modal civic-preview-modal max-w-xl" role="dialog" aria-modal="true" :aria-label="t('admin.civicTalk.admin.rptPreviewTitle')">
      <div class="civic-section-heading">
        <h3 class="text-vt-xl font-semibold text-vt-fg-1">{{ t('admin.civicTalk.admin.rptPreviewTitle') }}</h3>
        <button type="button" class="civic-modal-close" :aria-label="t('common.cancel')" @click="emit('close')">×</button>
      </div>

      <div v-if="target.type === 'material'" class="civic-preview-content">
        <dl>
          <div>
            <dt>{{ t('admin.civicTalk.events.preview.sourceName') }}</dt>
            <dd>{{ target.source_name || t('admin.civicTalk.unknownSource') }}</dd>
          </div>
          <div>
            <dt>{{ t('admin.civicTalk.events.preview.stance') }}</dt>
            <dd>{{ t(`admin.civicTalk.stance.${target.stance}`) }}</dd>
          </div>
          <div>
            <dt>{{ t('admin.civicTalk.events.preview.verifiedCount') }}</dt>
            <dd>{{ target.verified_count }}</dd>
          </div>
        </dl>
        <a v-if="target.source_url" class="civic-source-link" :href="target.source_url" target="_blank" rel="noopener noreferrer">
          {{ target.source_url }}
        </a>
        <p class="civic-entry__content">{{ target.content }}</p>
      </div>

      <div v-else-if="target.type === 'briefing'" class="civic-preview-content">
        <p class="text-vt-sm text-vt-fg-3">{{ t('admin.civicTalk.events.preview.version', { version: target.version }) }}</p>
        <dl>
          <div v-if="target.consensus">
            <dt>{{ t('admin.civicTalk.events.preview.consensus') }}</dt>
            <dd>{{ target.consensus }}</dd>
          </div>
          <div v-if="target.disputes">
            <dt>{{ t('admin.civicTalk.events.preview.disputes') }}</dt>
            <dd>{{ target.disputes }}</dd>
          </div>
          <div v-if="target.positions">
            <dt>{{ t('admin.civicTalk.events.preview.positions') }}</dt>
            <dd>{{ target.positions }}</dd>
          </div>
          <div v-if="target.narrative">
            <dt>{{ t('admin.civicTalk.events.preview.narrative') }}</dt>
            <dd>{{ target.narrative }}</dd>
          </div>
          <div v-if="target.opinion_prompt">
            <dt>{{ t('admin.civicTalk.events.preview.opinionPrompt') }}</dt>
            <dd>{{ target.opinion_prompt }}</dd>
          </div>
        </dl>
      </div>

      <div v-else class="civic-preview-content">
        <p class="civic-entry__content">{{ target.summary }}</p>
      </div>
    </section>
  </div>
</template>
