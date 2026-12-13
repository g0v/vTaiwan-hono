<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { CreationEvent } from './AdminCivicTalkManagerTypes'
import { formatDateTime } from './AdminCivicTalkManagerDates'

const props = defineProps<{ eventSearchQuery: string; eventSearchTerm: string; eventsLoading: boolean; creationEvents: readonly CreationEvent[]; eventPage: number; eventTotalPages: number }>()
const emit = defineEmits<{ 'update:eventSearchQuery': [query: string]; search: []; clear: []; preview: [event: CreationEvent]; 'previous-page': []; 'next-page': [] }>()
const { t } = useI18n()
const searchQuery = computed({ get: () => props.eventSearchQuery, set: value => emit('update:eventSearchQuery', value) })
</script>

<template>
  <section class="civic-card">
    <div class="civic-section-heading">
      <div>
        <h3 class="text-vt-lg font-semibold text-vt-fg-1">{{ t('admin.civicTalk.events.title') }}</h3>
        <p class="mt-vt-1 text-vt-sm text-vt-fg-3">{{ t('admin.civicTalk.events.hint', { n: 15 }) }}</p>
      </div>
    </div>

    <form class="civic-search" @submit.prevent="emit('search')">
      <label for="civic-event-search">{{ t('admin.civicTalk.events.search.label') }}</label>
      <div class="civic-search__controls">
        <input id="civic-event-search" v-model="searchQuery" type="search" :placeholder="t('admin.civicTalk.events.search.placeholder')" autocomplete="off" maxlength="200" />
        <button type="submit" class="civic-button" :disabled="eventsLoading">{{ t('admin.civicTalk.events.search.submit') }}</button>
        <button v-if="searchQuery || eventSearchTerm" type="button" class="civic-button" :disabled="eventsLoading" @click="emit('clear')">
          {{ t('admin.civicTalk.events.search.clear') }}
        </button>
      </div>
    </form>

    <p v-if="eventsLoading" class="civic-empty">{{ t('admin.civicTalk.loading') }}</p>
    <p v-else-if="creationEvents.length === 0" class="civic-empty">{{ eventSearchTerm ? t('admin.civicTalk.events.search.empty', { q: eventSearchTerm }) : t('admin.civicTalk.events.empty') }}</p>
    <div v-else class="civic-table-wrap">
      <table class="civic-table min-w-3xl">
        <thead>
          <tr>
            <th>{{ t('admin.civicTalk.events.columns.time') }}</th>
            <th>{{ t('admin.civicTalk.events.columns.action') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="event in creationEvents" :key="`${event.type}-${event.id}`">
            <td :data-label="t('admin.civicTalk.events.columns.time')">{{ formatDateTime(event.createdAt) }}</td>
            <td :data-label="t('admin.civicTalk.events.columns.action')">
              <div class="civic-event-action">
                <span>{{ t('admin.civicTalk.events.action.on', { actor: event.authorName || t('admin.civicTalk.unknownAuthor') }) }}</span>
                <a :href="`https://civic.vtaiwan.tw/issues/${event.issueId}`" target="_blank" rel="noopener noreferrer" class="civic-issue-link">{{ event.issueTitle }}</a>
                <span>{{ t('admin.civicTalk.events.action.created') }}</span>
                <button type="button" class="civic-event-item" @click="emit('preview', event)">{{ t(`admin.civicTalk.events.type.${event.type}`) }}</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <nav v-if="eventTotalPages > 1" class="civic-pagination" :aria-label="t('admin.civicTalk.events.pagination.ariaLabel')">
      <button type="button" class="civic-button" :disabled="eventPage === 1 || eventsLoading" @click="emit('previous-page')">{{ t('admin.civicTalk.events.pagination.previous') }}</button>
      <span class="text-vt-sm text-vt-fg-3">{{ t('admin.civicTalk.events.pagination.status', { page: eventPage, total: eventTotalPages }) }}</span>
      <button type="button" class="civic-button" :disabled="eventPage === eventTotalPages || eventsLoading" @click="emit('next-page')">{{ t('admin.civicTalk.events.pagination.next') }}</button>
    </nav>
  </section>
</template>
