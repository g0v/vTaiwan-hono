<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { RefreshCw } from 'lucide-vue-next'
import { type AuthSession, responseRequiresStepUp } from '../../../client/auth-session'
import AdminCivicTalkAbuseReports from './AdminCivicTalkAbuseReports.vue'
import AdminCivicTalkEvents from './AdminCivicTalkEvents.vue'
import AdminCivicTalkEventPreview from './AdminCivicTalkEventPreview.vue'
import AdminCivicTalkReportPreview from './AdminCivicTalkReportPreview.vue'
import type { AbuseReport, CreationEvent, Issue, IssueStatus, Material, Opinion } from './AdminCivicTalkManagerTypes'
import { formatDate } from './AdminCivicTalkManagerDates'

type ManagerSection = 'issues' | 'materials' | 'opinions' | 'events' | 'reports'

const props = defineProps<{ authSession?: AuthSession | null }>()

const emit = defineEmits<{ 'step-up-required': [] }>()
const { t } = useI18n()

const activeSection = ref<ManagerSection>('reports')
const issues = ref<Issue[]>([])
const issueSearchQuery = ref('')
const materials = ref<Material[]>([])
const opinions = ref<Opinion[]>([])
const creationEvents = ref<CreationEvent[]>([])
const eventSearchQuery = ref('')
const eventSearchTerm = ref('')
const materialIssueId = ref<number | null>(null)
const opinionIssueId = ref<number | null>(null)
const eventPage = ref(1)
const eventTotalPages = ref(0)
const issuesLoading = ref(false)
const detailsLoading = ref(false)
const eventsLoading = ref(false)
const abuseReports = ref<AbuseReport[]>([])
const reportsLoading = ref(false)
const error = ref<string | null>(null)
const previewEvent = ref<CreationEvent | null>(null)
const previewReport = ref<AbuseReport | null>(null)
const formOpen = ref(false)
const editingIssueId = ref<number | null>(null)
const submitting = ref(false)
const formError = ref<string | null>(null)
const formTitle = ref('')
const formDescription = ref('')
const formStatus = ref<IssueStatus>('collecting')
const formPolisEnabled = ref(false)

const filteredIssues = computed(() => {
  const searchQuery = issueSearchQuery.value.trim().toLocaleLowerCase()
  if (!searchQuery) return issues.value

  return issues.value.filter(issue => issue.title.toLocaleLowerCase().includes(searchQuery))
})
const selectedMaterialIssue = computed(() => issues.value.find(issue => issue.id === materialIssueId.value) ?? null)
const selectedOpinionIssue = computed(() => issues.value.find(issue => issue.id === opinionIssueId.value) ?? null)
const activeLoading = computed(() => {
  if (activeSection.value === 'issues') return issuesLoading.value
  if (activeSection.value === 'events') return eventsLoading.value
  if (activeSection.value === 'reports') return reportsLoading.value
  return detailsLoading.value
})

async function requestJson<T>(path: string, init?: RequestInit): Promise<T | null> {
  const response = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  if (await responseRequiresStepUp(response)) {
    emit('step-up-required')
    return null
  }
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return (await response.json()) as T
}

async function loadIssues() {
  issuesLoading.value = true
  error.value = null
  try {
    const data = await requestJson<{ issues: Issue[] }>('/api/admin/civic-talks/issues')
    if (data) issues.value = data.issues
  } catch (loadError) {
    console.error('Failed to load civic talk issues:', loadError)
    error.value = t('admin.civicTalk.loadFailed')
    issues.value = []
  } finally {
    issuesLoading.value = false
  }
}

async function loadMaterials() {
  if (!materialIssueId.value) {
    materials.value = []
    return
  }
  detailsLoading.value = true
  error.value = null
  try {
    const data = await requestJson<{ materials: Material[] }>(`/api/admin/civic-talks/issues/${materialIssueId.value}/materials`)
    if (data) materials.value = data.materials
  } catch (loadError) {
    console.error('Failed to load civic talk materials:', loadError)
    error.value = t('admin.civicTalk.loadFailed')
    materials.value = []
  } finally {
    detailsLoading.value = false
  }
}

async function loadOpinions() {
  if (!opinionIssueId.value) {
    opinions.value = []
    return
  }
  detailsLoading.value = true
  error.value = null
  try {
    const data = await requestJson<{ opinions: Opinion[] }>(`/api/admin/civic-talks/issues/${opinionIssueId.value}/opinions`)
    if (data) opinions.value = data.opinions
  } catch (loadError) {
    console.error('Failed to load civic talk opinions:', loadError)
    error.value = t('admin.civicTalk.loadFailed')
    opinions.value = []
  } finally {
    detailsLoading.value = false
  }
}

async function loadCreationEvents() {
  eventsLoading.value = true
  error.value = null
  try {
    const searchParams = new URLSearchParams({ page: String(eventPage.value) })
    if (eventSearchTerm.value) searchParams.set('q', eventSearchTerm.value)
    const data = await requestJson<{ events: CreationEvent[]; page: number; totalPages: number }>(`/api/admin/civic-talks/events?${searchParams}`)
    if (!data) return
    creationEvents.value = data.events
    eventPage.value = data.page
    eventTotalPages.value = data.totalPages
  } catch (loadError) {
    console.error('Failed to load civic talk creation events:', loadError)
    error.value = t('admin.civicTalk.events.loadFailed')
    creationEvents.value = []
    eventTotalPages.value = 0
  } finally {
    eventsLoading.value = false
  }
}

async function loadAbuseReports() {
  reportsLoading.value = true
  error.value = null
  try {
    const data = await requestJson<{ reports: AbuseReport[] }>('/api/admin/civic-talks/abuse-reports')
    if (data) abuseReports.value = data.reports
  } catch (loadError) {
    console.error('Failed to load civic talk abuse reports:', loadError)
    error.value = t('admin.civicTalk.loadFailed')
    abuseReports.value = []
  } finally {
    reportsLoading.value = false
  }
}

async function resolveReport(id: number, action: 'false_report' | 'confirmed_abuse', banUser = true) {
  const confirmKey =
    action === 'false_report'
      ? banUser
        ? 'admin.civicTalk.admin.rptConfirmFalse'
        : 'admin.civicTalk.admin.rptConfirmFalseNoBan'
      : banUser
        ? 'admin.civicTalk.admin.rptConfirmAbuse'
        : 'admin.civicTalk.admin.rptConfirmAbuseNoBan'
  if (!window.confirm(t(confirmKey))) return
  try {
    const data = await requestJson<{ ok: boolean }>(`/api/admin/civic-talks/abuse-reports/${id}/resolve`, {
      method: 'PATCH',
      body: JSON.stringify({ action, banUser }),
    })
    if (!data) return
    await loadAbuseReports()
  } catch (resolveError) {
    console.error('Failed to resolve abuse report:', resolveError)
    error.value = t('admin.civicTalk.admin.rptToastFail')
  }
}

function openEditIssue(issue: Issue) {
  editingIssueId.value = issue.id
  formTitle.value = issue.title
  formDescription.value = issue.description ?? ''
  formStatus.value = issue.status
  formPolisEnabled.value = issue.polis_id !== null
  formError.value = null
  formOpen.value = true
}

function closeForm() {
  formOpen.value = false
  editingIssueId.value = null
  formError.value = null
}

function issuePayload() {
  return {
    title: formTitle.value,
    description: formDescription.value,
    status: formStatus.value,
    polisEnabled: formPolisEnabled.value,
  }
}

async function saveIssue() {
  if (!formTitle.value.trim()) {
    formError.value = t('admin.civicTalk.issue.titleRequired')
    return
  }
  const issueId = editingIssueId.value
  if (issueId === null) return
  submitting.value = true
  formError.value = null
  try {
    const data = await requestJson<{ ok: boolean }>(`/api/admin/civic-talks/issues/${issueId}`, {
      method: 'PUT',
      body: JSON.stringify(issuePayload()),
    })
    if (!data) return
    closeForm()
    await loadIssues()
  } catch (saveError) {
    console.error('Failed to save civic talk issue:', saveError)
    formError.value = t('admin.civicTalk.saveFailed')
  } finally {
    submitting.value = false
  }
}

async function deleteIssue(issue: Issue) {
  if (!window.confirm(t('admin.civicTalk.issue.confirmDelete', { title: issue.title }))) return
  try {
    const data = await requestJson<{ ok: boolean }>(`/api/admin/civic-talks/issues/${issue.id}`, { method: 'DELETE' })
    if (!data) return
    if (materialIssueId.value === issue.id) materialIssueId.value = null
    if (opinionIssueId.value === issue.id) opinionIssueId.value = null
    await loadIssues()
  } catch (deleteError) {
    console.error('Failed to delete civic talk issue:', deleteError)
    error.value = t('admin.civicTalk.saveFailed')
  }
}

async function deleteMaterial(material: Material) {
  if (!window.confirm(t('admin.civicTalk.material.confirmDelete'))) return
  try {
    const data = await requestJson<{ ok: boolean }>(`/api/admin/civic-talks/materials/${material.id}`, { method: 'DELETE' })
    if (!data) return
    await Promise.all([loadMaterials(), loadIssues()])
  } catch (deleteError) {
    console.error('Failed to delete civic talk material:', deleteError)
    error.value = t('admin.civicTalk.saveFailed')
  }
}

async function deleteOpinion(opinion: Opinion) {
  if (!window.confirm(t('admin.civicTalk.opinion.confirmDelete'))) return
  try {
    const data = await requestJson<{ ok: boolean }>(`/api/admin/civic-talks/opinions/${opinion.id}`, { method: 'DELETE' })
    if (!data) return
    await Promise.all([loadOpinions(), loadIssues()])
  } catch (deleteError) {
    console.error('Failed to delete civic talk opinion:', deleteError)
    error.value = t('admin.civicTalk.saveFailed')
  }
}

function showIssueMaterials(issueId: number) {
  activeSection.value = 'materials'
  materialIssueId.value = issueId
}

function showIssueOpinions(issueId: number) {
  activeSection.value = 'opinions'
  opinionIssueId.value = issueId
}

function returnToIssues() {
  activeSection.value = 'issues'
}

function showCreationEvents() {
  eventPage.value = 1
  if (activeSection.value === 'events') {
    void loadCreationEvents()
    return
  }
  activeSection.value = 'events'
}

function submitEventSearch() {
  eventSearchTerm.value = eventSearchQuery.value.trim()
  if (eventPage.value === 1) {
    void loadCreationEvents()
    return
  }
  eventPage.value = 1
}

function clearEventSearch() {
  if (!eventSearchQuery.value && !eventSearchTerm.value) return
  eventSearchQuery.value = ''
  submitEventSearch()
}

function showReports() {
  if (activeSection.value === 'reports') {
    void loadAbuseReports()
    return
  }
  activeSection.value = 'reports'
}

function refreshActiveSection() {
  if (activeSection.value === 'issues') return void loadIssues()
  if (activeSection.value === 'materials') return void loadMaterials()
  if (activeSection.value === 'opinions') return void loadOpinions()
  if (activeSection.value === 'reports') return void loadAbuseReports()
  return void loadCreationEvents()
}

function previewEventRecord(event: CreationEvent) {
  previewEvent.value = event
}

function closePreview() {
  previewEvent.value = null
}

function previewReportTarget(report: AbuseReport) {
  previewReport.value = report
}

function closeReportPreview() {
  previewReport.value = null
}

function previousEventPage() {
  if (eventPage.value > 1) eventPage.value -= 1
}

function nextEventPage() {
  if (eventPage.value < eventTotalPages.value) eventPage.value += 1
}

watch(materialIssueId, () => {
  if (activeSection.value === 'materials') void loadMaterials()
})

watch(opinionIssueId, () => {
  if (activeSection.value === 'opinions') void loadOpinions()
})

watch(eventPage, () => {
  if (activeSection.value === 'events') void loadCreationEvents()
})

watch(activeSection, section => {
  if (section === 'materials') void loadMaterials()
  if (section === 'opinions') void loadOpinions()
  if (section === 'events') void loadCreationEvents()
  if (section === 'reports' && abuseReports.value.length === 0) void loadAbuseReports()
})

onMounted(() => {
  void loadAbuseReports()
  void loadIssues()
})
</script>

<template>
  <section class="space-y-vt-6">
    <header class="civic-header">
      <div>
        <h2 class="text-vt-xl font-semibold text-vt-fg-1">{{ t('admin.civicTalk.title') }}</h2>
        <p class="mt-vt-1 text-vt-sm text-vt-fg-3">{{ t('admin.civicTalk.hint') }}</p>
      </div>
      <div class="civic-header__actions">
        <button
          type="button"
          class="civic-button civic-icon-button"
          :aria-label="t('admin.civicTalk.refresh')"
          :title="t('admin.civicTalk.refresh')"
          :disabled="activeLoading"
          @click="refreshActiveSection"
        >
          <RefreshCw aria-hidden="true" />
        </button>
      </div>
    </header>

    <p v-if="error" class="civic-notice civic-notice--error" role="alert">{{ error }}</p>

    <nav class="civic-tabs" role="tablist" :aria-label="t('admin.civicTalk.tabs.ariaLabel')">
      <button type="button" role="tab" class="civic-tab" :class="{ 'civic-tab--active': activeSection === 'reports' }" :aria-selected="activeSection === 'reports'" @click="showReports">
        {{ t('admin.civicTalk.tabs.reports') }}
      </button>
      <button
        type="button"
        role="tab"
        class="civic-tab"
        :class="{ 'civic-tab--active': activeSection === 'issues' || activeSection === 'materials' || activeSection === 'opinions' }"
        :aria-selected="activeSection === 'issues' || activeSection === 'materials' || activeSection === 'opinions'"
        @click="returnToIssues"
      >
        {{ t('admin.civicTalk.tabs.agenda') }}
      </button>
      <button type="button" role="tab" class="civic-tab" :class="{ 'civic-tab--active': activeSection === 'events' }" :aria-selected="activeSection === 'events'" @click="showCreationEvents">
        {{ t('admin.civicTalk.tabs.events') }}
      </button>
    </nav>

    <section v-show="activeSection === 'issues'" class="civic-card">
      <div class="civic-section-heading">
        <div>
          <h3 class="text-vt-lg font-semibold text-vt-fg-1">{{ t('admin.civicTalk.issue.title') }}</h3>
          <p class="mt-vt-1 text-vt-sm text-vt-fg-3">{{ t('admin.civicTalk.issue.hint') }}</p>
        </div>
      </div>
      <label class="civic-search">
        <span>{{ t('admin.civicTalk.issue.search.label') }}</span>
        <input v-model="issueSearchQuery" type="search" :placeholder="t('admin.civicTalk.issue.search.placeholder')" autocomplete="off" />
      </label>

      <p v-if="issuesLoading" class="civic-empty">{{ t('admin.civicTalk.loading') }}</p>
      <p v-else-if="issues.length === 0" class="civic-empty">{{ t('admin.civicTalk.issue.empty') }}</p>
      <p v-else-if="filteredIssues.length === 0" class="civic-empty">{{ t('admin.civicTalk.issue.search.empty') }}</p>
      <div v-else class="civic-table-wrap">
        <table class="civic-table min-w-3xl">
          <thead>
            <tr>
              <th>{{ t('admin.civicTalk.columns.title') }}</th>
              <th>{{ t('admin.civicTalk.columns.status') }}</th>
              <th>{{ t('admin.civicTalk.columns.materials') }}</th>
              <th>{{ t('admin.civicTalk.columns.opinions') }}</th>
              <th>{{ t('admin.civicTalk.columns.author') }}</th>
              <th>{{ t('admin.civicTalk.columns.createdAt') }}</th>
              <th>{{ t('admin.civicTalk.columns.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="issue in filteredIssues" :key="issue.id">
              <td :data-label="t('admin.civicTalk.columns.title')">
                <a :href="`https://civic.vtaiwan.tw/issues/${issue.id}`" target="_blank" rel="noopener noreferrer" class="civic-issue-link font-medium">{{ issue.title }}</a>
              </td>
              <td :data-label="t('admin.civicTalk.columns.status')">
                <span class="civic-status">{{ t(`admin.civicTalk.status.${issue.status}`) }}</span>
              </td>
              <td :data-label="t('admin.civicTalk.columns.materials')">
                <button type="button" class="civic-detail-button" :aria-label="t('admin.civicTalk.columns.materials')" :disabled="issue.material_count === 0" @click="showIssueMaterials(issue.id)">
                  {{ issue.material_count }}
                </button>
              </td>
              <td :data-label="t('admin.civicTalk.columns.opinions')">
                <button type="button" class="civic-detail-button" :aria-label="t('admin.civicTalk.columns.opinions')" :disabled="issue.opinion_count === 0" @click="showIssueOpinions(issue.id)">
                  {{ issue.opinion_count }}
                </button>
              </td>
              <td :data-label="t('admin.civicTalk.columns.author')">{{ issue.author_name || t('admin.civicTalk.unknownAuthor') }}</td>
              <td :data-label="t('admin.civicTalk.columns.createdAt')">{{ formatDate(issue.created_at) }}</td>
              <td :data-label="t('admin.civicTalk.columns.actions')">
                <div class="civic-actions">
                  <button type="button" class="civic-link" @click="openEditIssue(issue)">{{ t('admin.civicTalk.edit') }}</button>
                  <button type="button" class="civic-link" :disabled="issue.material_count === 0" @click="showIssueMaterials(issue.id)">{{ t('admin.civicTalk.manageMaterials') }}</button>
                  <button type="button" class="civic-link" :disabled="issue.opinion_count === 0" @click="showIssueOpinions(issue.id)">{{ t('admin.civicTalk.manageOpinions') }}</button>
                  <button type="button" class="civic-link civic-link--danger" @click="deleteIssue(issue)">{{ t('admin.civicTalk.delete') }}</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-show="activeSection === 'materials'" class="civic-card">
      <div class="civic-section-heading">
        <div>
          <h3 class="text-vt-lg font-semibold text-vt-fg-1">{{ t('admin.civicTalk.material.title') }}</h3>
          <p class="mt-vt-1 text-vt-sm text-vt-fg-3">{{ t('admin.civicTalk.material.hint') }}</p>
        </div>
        <button type="button" class="civic-button" @click="returnToIssues">{{ t('admin.civicTalk.backToIssues') }}</button>
      </div>
      <p v-if="selectedMaterialIssue" class="civic-selected-issue">{{ selectedMaterialIssue.title }}</p>
      <p v-if="!materialIssueId" class="civic-empty">{{ t('admin.civicTalk.selectRequired') }}</p>
      <p v-else-if="detailsLoading" class="civic-empty">{{ t('admin.civicTalk.loading') }}</p>
      <p v-else-if="materials.length === 0" class="civic-empty">{{ t('admin.civicTalk.material.empty') }}</p>
      <div v-else class="space-y-vt-3">
        <article v-for="material in materials" :key="material.id" class="civic-entry">
          <div class="civic-entry__heading">
            <div>
              <h4 class="font-medium text-vt-fg-1">{{ material.source_name || t('admin.civicTalk.unknownSource') }}</h4>
              <p class="mt-vt-1 text-vt-sm text-vt-fg-3">{{ t(`admin.civicTalk.stance.${material.stance}`) }} · {{ formatDate(material.created_at) }}</p>
            </div>
            <button type="button" class="civic-link civic-link--danger" @click="deleteMaterial(material)">{{ t('admin.civicTalk.delete') }}</button>
          </div>
          <a v-if="material.source_url" class="civic-source-link" :href="material.source_url" target="_blank" rel="noopener noreferrer">{{ material.source_url }}</a>
          <p class="civic-entry__content">{{ material.content }}</p>
          <p class="mt-vt-3 text-vt-sm text-vt-fg-3">{{ t('admin.civicTalk.author', { name: material.author_name || t('admin.civicTalk.unknownAuthor') }) }}</p>
        </article>
      </div>
    </section>

    <section v-show="activeSection === 'opinions'" class="civic-card">
      <div class="civic-section-heading">
        <div>
          <h3 class="text-vt-lg font-semibold text-vt-fg-1">{{ t('admin.civicTalk.opinion.title') }}</h3>
          <p class="mt-vt-1 text-vt-sm text-vt-fg-3">{{ t('admin.civicTalk.opinion.hint') }}</p>
        </div>
        <button type="button" class="civic-button" @click="returnToIssues">{{ t('admin.civicTalk.backToIssues') }}</button>
      </div>
      <p v-if="selectedOpinionIssue" class="civic-selected-issue">{{ selectedOpinionIssue.title }}</p>
      <p v-if="!opinionIssueId" class="civic-empty">{{ t('admin.civicTalk.selectRequired') }}</p>
      <p v-else-if="detailsLoading" class="civic-empty">{{ t('admin.civicTalk.loading') }}</p>
      <p v-else-if="opinions.length === 0" class="civic-empty">{{ t('admin.civicTalk.opinion.empty') }}</p>
      <div v-else class="space-y-vt-3">
        <article v-for="opinion in opinions" :key="opinion.id" class="civic-entry">
          <div class="civic-entry__heading">
            <p class="text-vt-sm text-vt-fg-3">{{ formatDate(opinion.created_at) }}</p>
            <button type="button" class="civic-link civic-link--danger" @click="deleteOpinion(opinion)">{{ t('admin.civicTalk.delete') }}</button>
          </div>
          <p class="civic-entry__content">{{ opinion.summary }}</p>
          <p class="mt-vt-3 text-vt-sm text-vt-fg-3">{{ t('admin.civicTalk.author', { name: opinion.author_name || t('admin.civicTalk.unknownAuthor') }) }}</p>
        </article>
      </div>
    </section>

    <AdminCivicTalkEvents
      v-show="activeSection === 'events'"
      v-model:event-search-query="eventSearchQuery"
      :event-search-term="eventSearchTerm"
      :events-loading="eventsLoading"
      :creation-events="creationEvents"
      :event-page="eventPage"
      :event-total-pages="eventTotalPages"
      @search="submitEventSearch"
      @clear="clearEventSearch"
      @preview="previewEventRecord"
      @previous-page="previousEventPage"
      @next-page="nextEventPage"
    />

    <AdminCivicTalkAbuseReports
      v-show="activeSection === 'reports'"
      :auth-session="props.authSession"
      :abuse-reports="abuseReports"
      :reports-loading="reportsLoading"
      @preview="previewReportTarget"
      @resolve="resolveReport"
    />

    <div v-if="formOpen" class="civic-modal-backdrop" role="presentation" @click.self="closeForm">
      <form class="civic-modal max-w-xl" role="dialog" aria-modal="true" :aria-label="t('admin.civicTalk.issue.editTitle')" @submit.prevent="saveIssue">
        <div class="civic-section-heading">
          <h3 class="text-vt-xl font-semibold text-vt-fg-1">{{ t('admin.civicTalk.issue.editTitle') }}</h3>
          <button type="button" class="civic-modal-close" :aria-label="t('common.cancel')" :disabled="submitting" @click="closeForm">×</button>
        </div>
        <label class="civic-field">
          <span>{{ t('admin.civicTalk.issue.fields.title') }}</span>
          <input v-model="formTitle" type="text" maxlength="200" required />
        </label>
        <label class="civic-field">
          <span>{{ t('admin.civicTalk.issue.fields.description') }}</span>
          <textarea v-model="formDescription" rows="5" maxlength="10000" />
        </label>
        <label class="civic-field">
          <span>{{ t('admin.civicTalk.issue.fields.status') }}</span>
          <select v-model="formStatus">
            <option value="collecting">{{ t('admin.civicTalk.status.collecting') }}</option>
            <option value="summarizing">{{ t('admin.civicTalk.status.summarizing') }}</option>
            <option value="published">{{ t('admin.civicTalk.status.published') }}</option>
          </select>
        </label>
        <label class="civic-check">
          <input v-model="formPolisEnabled" type="checkbox" />
          <span>{{ t('admin.civicTalk.issue.fields.polisEnabled') }}</span>
        </label>
        <p v-if="formError" class="civic-notice civic-notice--error" role="alert">{{ formError }}</p>
        <div class="civic-modal__actions">
          <button type="submit" class="civic-button civic-button--primary" :disabled="submitting">{{ submitting ? t('admin.civicTalk.saving') : t('admin.civicTalk.save') }}</button>
          <button type="button" class="civic-button" :disabled="submitting" @click="closeForm">{{ t('common.cancel') }}</button>
        </div>
      </form>
    </div>

    <AdminCivicTalkEventPreview v-if="previewEvent" :preview-event="previewEvent" @close="closePreview" />
    <AdminCivicTalkReportPreview v-if="previewReport?.target" :target="previewReport.target" @close="closeReportPreview" />
  </section>
</template>

<style scoped src="./AdminCivicTalkManager.css"></style>
