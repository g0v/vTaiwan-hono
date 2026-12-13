<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ExternalLink } from 'lucide-vue-next'
import type { AuthSession } from '../../../client/auth-session'
import type { AbuseReport } from './AdminCivicTalkManagerTypes'
import { formatDate } from './AdminCivicTalkManagerDates'

const props = defineProps<{ authSession?: AuthSession | null; abuseReports: readonly AbuseReport[]; reportsLoading: boolean }>()
const emit = defineEmits<{ preview: [report: AbuseReport]; resolve: [id: number, action: 'false_report' | 'confirmed_abuse', banUser: boolean] }>()
const { t } = useI18n()
const reportSearchQuery = ref('')

// 濫用回報一次全數載入（端點無分頁），故與議題分頁同樣在前端即時過濾。
const filteredReports = computed(() => {
  const searchQuery = reportSearchQuery.value.trim().toLocaleLowerCase()
  if (!searchQuery) return props.abuseReports

  return props.abuseReports.filter(report =>
    [String(report.id), report.reporter_name ?? '', report.reporter_email, report.description ?? ''].some(field => field.toLocaleLowerCase().includes(searchQuery))
  )
})

const REASON_I18N: Record<string, string> = {
  spam: 'admin.civicTalk.admin.rptReasonSpam',
  hate_speech: 'admin.civicTalk.admin.rptReasonHate',
  defamation: 'admin.civicTalk.admin.rptReasonDefame',
  misinformation: 'admin.civicTalk.admin.rptReasonMisinfo',
  other: 'admin.civicTalk.admin.rptReasonOther',
}

function reportTargetUrl(report: AbuseReport) {
  if (!report.target_issue_id) return ''
  if (report.material_id) return `https://civic.vtaiwan.tw/issues/${report.target_issue_id}/source/${report.material_id}`
  if (report.opinion_id) return `https://civic.vtaiwan.tw/issues/${report.target_issue_id}/comment/${report.opinion_id}`
  if (report.briefing_id) return `https://civic.vtaiwan.tw/issues/${report.target_issue_id}`
  return ''
}
</script>

<template>
  <section class="civic-card">
    <div class="civic-section-heading">
      <div>
        <h3 class="text-vt-lg font-semibold text-vt-fg-1">{{ t('admin.civicTalk.admin.reportsTab') }}</h3>
      </div>
    </div>

    <label class="civic-search">
      <span>{{ t('admin.civicTalk.admin.rptSearchLabel') }}</span>
      <input v-model="reportSearchQuery" type="search" :placeholder="t('admin.civicTalk.admin.rptSearchPlaceholder')" autocomplete="off" />
    </label>

    <p v-if="reportsLoading" class="civic-empty">{{ t('admin.civicTalk.loading') }}</p>
    <p v-else-if="abuseReports.length === 0" class="civic-empty">{{ t('admin.civicTalk.admin.reportsEmpty') }}</p>
    <p v-else-if="filteredReports.length === 0" class="civic-empty">{{ t('admin.civicTalk.admin.rptSearchEmpty') }}</p>
    <div v-else class="civic-table-wrap">
      <table class="civic-table civic-report-table">
        <colgroup>
          <col />
          <col />
          <col />
          <col />
          <col />
          <col />
          <col />
          <col />
        </colgroup>
        <thead>
          <tr>
            <th>{{ t('admin.civicTalk.admin.rptThId') }}</th>
            <th>{{ t('admin.civicTalk.admin.rptThReporter') }}</th>
            <th>{{ t('admin.civicTalk.admin.rptThTarget') }}</th>
            <th>{{ t('admin.civicTalk.admin.rptThReason') }}</th>
            <th>{{ t('admin.civicTalk.admin.rptThDesc') }}</th>
            <th>{{ t('admin.civicTalk.admin.rptThStatus') }}</th>
            <th>{{ t('admin.civicTalk.admin.rptThCreated') }}</th>
            <th>{{ t('admin.civicTalk.columns.actions') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in filteredReports" :key="r.id">
            <td :data-label="t('admin.civicTalk.admin.rptThId')">{{ r.id }}</td>
            <td :data-label="t('admin.civicTalk.admin.rptThReporter')">
              <div>
                <div>{{ r.reporter_name || t('admin.civicTalk.unknownAuthor') }}</div>
                <div class="text-vt-xs text-vt-fg-3">{{ r.reporter_email }}</div>
              </div>
            </td>
            <td :data-label="t('admin.civicTalk.admin.rptThTarget')">
              <template v-if="r.target && reportTargetUrl(r)">
                <div class="civic-report-target">
                  <button type="button" class="civic-event-item" @click="emit('preview', r)">
                    <template v-if="r.material_id">{{ t('admin.civicTalk.admin.rptTargetMaterial') }}{{ r.material_id }}</template>
                    <template v-else-if="r.opinion_id">{{ t('admin.civicTalk.admin.rptTargetOpinion') }}{{ r.opinion_id }}</template>
                    <template v-else>{{ t('admin.civicTalk.admin.rptTargetBriefing') }}{{ r.briefing_id }}</template>
                  </button>
                  <a
                    :href="reportTargetUrl(r)"
                    class="civic-detail-button civic-report-target__link"
                    target="_blank"
                    rel="noopener noreferrer"
                    :aria-label="t('admin.civicTalk.admin.rptOpenTarget')"
                    :title="t('admin.civicTalk.admin.rptOpenTarget')"
                  >
                    <ExternalLink aria-hidden="true" />
                  </a>
                </div>
              </template>
              <span v-else class="text-vt-xs text-vt-fg-3">{{ t('admin.civicTalk.admin.rptTargetDeleted') }}</span>
            </td>
            <td :data-label="t('admin.civicTalk.admin.rptThReason')">{{ t(REASON_I18N[r.reason] ?? 'admin.civicTalk.admin.rptReasonOther') }}</td>
            <td :data-label="t('admin.civicTalk.admin.rptThDesc')">
              <div v-if="r.description" class="civic-report-description text-vt-xs" tabindex="0" role="region" :aria-label="t('admin.civicTalk.admin.rptThDesc')">
                {{ r.description }}
              </div>
              <span v-else class="text-vt-xs text-vt-fg-3">—</span>
            </td>
            <td :data-label="t('admin.civicTalk.admin.rptThStatus')">
              <span
                class="rpt-status"
                :class="{
                  'rpt-status--pending': r.review_status === 'pending',
                  'rpt-status--abuse': r.review_status === 'resolved_abuse',
                  'rpt-status--false': r.review_status === 'resolved_false',
                }"
              >
                <template v-if="r.review_status === 'pending'">{{ t('admin.civicTalk.admin.rptStatusPending') }}</template>
                <template v-else-if="r.review_status === 'resolved_false'">{{ t('admin.civicTalk.admin.rptStatusFalse') }}</template>
                <template v-else>{{ t('admin.civicTalk.admin.rptStatusAbuse') }}</template>
              </span>
            </td>
            <td :data-label="t('admin.civicTalk.admin.rptThCreated')" class="text-vt-xs text-vt-fg-3">{{ formatDate(r.created_at) }}</td>
            <td :data-label="t('admin.civicTalk.columns.actions')">
              <template v-if="r.review_status === 'pending'">
                <div class="civic-actions civic-actions--col">
                  <button
                    type="button"
                    class="civic-link"
                    :disabled="authSession?.role !== 'super-admin' || r.reporter_id === authSession?.user?.id"
                    :title="
                      authSession?.role !== 'super-admin'
                        ? t('admin.civicTalk.admin.rptNeedSuperAdmin')
                        : r.reporter_id === authSession?.user?.id
                          ? t('admin.civicTalk.admin.rptCannotBanSelf')
                          : undefined
                    "
                    @click="emit('resolve', r.id, 'false_report', true)"
                  >
                    {{ t('admin.civicTalk.admin.rptBtnFalse') }}
                  </button>
                  <button
                    type="button"
                    class="civic-link civic-link--danger"
                    :disabled="authSession?.role !== 'super-admin' || r.target_author_id === authSession?.user?.id"
                    :title="
                      authSession?.role !== 'super-admin'
                        ? t('admin.civicTalk.admin.rptNeedSuperAdmin')
                        : r.target_author_id === authSession?.user?.id
                          ? t('admin.civicTalk.admin.rptCannotBanSelf')
                          : undefined
                    "
                    @click="emit('resolve', r.id, 'confirmed_abuse', true)"
                  >
                    {{ t('admin.civicTalk.admin.rptBtnAbuse') }}
                  </button>
                  <button
                    type="button"
                    class="civic-link"
                    :disabled="authSession?.role !== 'super-admin'"
                    :title="authSession?.role !== 'super-admin' ? t('admin.civicTalk.admin.rptNeedSuperAdmin') : undefined"
                    @click="emit('resolve', r.id, 'false_report', false)"
                  >
                    {{ t('admin.civicTalk.admin.rptBtnFalseNoBan') }}
                  </button>
                  <button
                    type="button"
                    class="civic-link civic-link--danger"
                    :disabled="authSession?.role !== 'super-admin'"
                    :title="authSession?.role !== 'super-admin' ? t('admin.civicTalk.admin.rptNeedSuperAdmin') : undefined"
                    @click="emit('resolve', r.id, 'confirmed_abuse', false)"
                  >
                    {{ t('admin.civicTalk.admin.rptBtnAbuseNoBan') }}
                  </button>
                  <span v-if="!r.target_author_id" class="text-vt-xs text-vt-fg-3">{{ t('admin.civicTalk.admin.rptNoAuthor') }}</span>
                </div>
              </template>
              <span v-else class="text-vt-xs text-vt-fg-3">—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
