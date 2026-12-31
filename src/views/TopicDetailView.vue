<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import UiIconWrapper from '../components/ui/UiIconWrapper.vue'
import TopicDetailProgress from '../components/topicDetail/TopicDetailProgress.vue'
import TopicDetailSlide from '../components/topicDetail/TopicDetailSlide.vue'
import TopicDetailTimeline from '../components/topicDetail/TopicDetailTimeline.vue'
import { getTopicDetail, getTopicSummaries, type TopicPost, type TopicSummary } from '../lib/topic-history'
import { getCurrentTopics, isCurrentTopicRoute, type CurrentTopic } from '../lib/current-topics'
import { titleForTopicDetail } from '../ssr/heads'

const route = useRoute()
const { t, locale } = useI18n()

const topic = ref<TopicSummary | null>(null)
const currentTopic = ref<CurrentTopic | null>(null)
const currentLoadError = ref(false)
const embedUrl = computed(() => {
  if (!currentTopic.value) return undefined
  const url = new URL(currentTopic.value.embedUrl)
  url.searchParams.set('language', locale.value)
  return url.href
})
const posts = ref<readonly TopicPost[]>([])
const loading = ref(true)
let topicLoadRequestId = 0

const topicId = computed(() => String(route.params.id ?? ''))

const syncTopicTitle = () => {
  const title = currentTopic.value?.title ?? topic.value?.title
  if (typeof window === 'undefined' || typeof document === 'undefined' || !title) return
  document.title = titleForTopicDetail(topicId.value, t, title)
}

const loadTopic = async () => {
  const requestId = ++topicLoadRequestId
  const requestedTopicId = topicId.value
  const isCurrentRequest = () => requestId === topicLoadRequestId && requestedTopicId === topicId.value

  try {
    loading.value = true
    topic.value = null
    currentTopic.value = null
    currentLoadError.value = false
    posts.value = []
    if (isCurrentTopicRoute(requestedTopicId)) {
      const topics = await getCurrentTopics()
      if (!isCurrentRequest()) return
      currentTopic.value = topics.find(item => item.routeName === requestedTopicId) ?? null
      syncTopicTitle()
      return
    }
    const allTopics = await getTopicSummaries()

    if (!isCurrentRequest()) return

    const targetTopic = allTopics.find(item => item.routeName === requestedTopicId)
    if (!targetTopic) return

    const detail = await getTopicDetail(targetTopic.id)

    if (!isCurrentRequest()) return

    posts.value = detail.posts
    topic.value = targetTopic
    syncTopicTitle()
  } catch (error) {
    if (!isCurrentRequest()) return

    console.error('Error loading topic:', error)
    currentLoadError.value = isCurrentTopicRoute(requestedTopicId)
    topic.value = null
  } finally {
    if (isCurrentRequest()) loading.value = false
  }
}

onMounted(() => {
  loadTopic()
})

watch(topicId, () => {
  void loadTopic()
})

// 社群爬蟲不執行 hydration；OG/Twitter title 保留 SSR 的 routeName fallback。
// 瀏覽器切換語言時，全域 head 同步會先恢復 fallback，再由議題頁補回實際名稱。
watch(locale, syncTopicTitle)
</script>

<template>
  <div class="topic-detail-page vt-under-navbar">
    <main v-if="currentTopic" class="mx-auto max-w-5xl px-vt-4 pb-vt-16">
      <RouterLink to="/topics" class="mb-vt-4 inline-flex items-center gap-vt-2 text-vt-sm text-vt-fg-3 transition-colors hover:text-vt-democratic-red">
        {{ t('topics.detail.backToList') }}
      </RouterLink>
      <TopicDetailProgress :status="currentTopic.status" />
      <section class="py-vt-8 text-center">
        <h1 class="font-vt-serif text-vt-4xl font-bold text-vt-fg-1 md:text-vt-5xl">{{ currentTopic.title }}</h1>
        <p v-if="currentTopic.description" class="mx-auto mt-vt-4 max-w-2xl text-vt-base text-vt-fg-2">{{ currentTopic.description }}</p>
      </section>
      <iframe
        v-if="embedUrl"
        :src="embedUrl"
        :title="currentTopic.title"
        class="w-full rounded-vt-2xl border border-vt-border bg-vt-bg-1"
        width="640"
        height="640"
        referrerpolicy="no-referrer"
        sandbox="allow-same-origin allow-top-navigation-by-user-activation"
      />
      <a :href="currentTopic.fullUrl" class="vt-btn vt-btn-primary mt-vt-4" target="_blank" rel="noopener noreferrer">{{ t('topics.detail.openCivicTalk') }}</a>
    </main>
    <main v-else-if="topic" class="pb-vt-16">
      <div class="mx-auto max-w-5xl px-vt-4">
        <RouterLink to="/topics" class="mb-vt-4 inline-flex items-center gap-vt-2 text-vt-sm text-vt-fg-3 transition-colors hover:text-vt-democratic-red">
          {{ t('topics.detail.backToList') }}
        </RouterLink>
        <TopicDetailProgress :status="topic.status" />
      </div>

      <section class="px-vt-4 pt-vt-12 pb-vt-8 text-center">
        <div class="mx-auto max-w-4xl">
          <span v-if="topic.tags[0]" class="inline-flex rounded-vt-full border border-vt-democratic-red/20 bg-vt-red-tint px-vt-3 py-vt-1 text-vt-xs font-bold text-vt-democratic-red">{{
            topic.tags[0]
          }}</span>
          <h1 class="mt-vt-4 font-vt-serif text-vt-4xl font-bold text-vt-fg-1 md:text-vt-5xl">{{ topic.title }}</h1>
          <p v-if="topic.slogan" class="mx-auto mt-vt-4 max-w-2xl text-vt-base text-vt-fg-2">{{ topic.slogan }}</p>
        </div>
      </section>

      <TopicDetailSlide v-if="posts[0]" :post="posts[0]" />

      <section class="pt-vt-8">
        <div class="mx-auto max-w-5xl px-vt-4">
          <h2 class="mx-auto mb-vt-6 flex w-fit items-center rounded-vt-full bg-vt-bg-1 px-vt-6 py-vt-2 text-vt-sm font-bold text-vt-democratic-red shadow-vt-sm">
            <UiIconWrapper name="calendar" :size="16" class="mr-2" />
            <span class="hidden md:inline">{{ t('topics.detail.timeline') }}</span>
            <span class="md:hidden">{{ t('topics.detail.timelineShort') }}</span>
          </h2>
          <div class="overflow-hidden rounded-vt-2xl bg-vt-bg-1 shadow-vt-lg">
            <TopicDetailTimeline :posts="posts" />
          </div>
        </div>
      </section>
    </main>

    <div v-else-if="!loading && currentLoadError" class="pb-vt-16 text-center" role="status">
      <p class="mb-4">{{ t('home.activeTopics.loadError') }}</p>
      <button type="button" class="vt-btn vt-btn-primary" @click="loadTopic">{{ t('common.retry') }}</button>
    </div>
    <div v-else-if="!loading" class="pb-vt-16">
      <div class="mx-auto px-4 text-center">
        <h1 class="mb-4 text-4xl font-bold">{{ t('topics.detail.notFound') }}</h1>
        <p class="mb-8 text-lg text-gray-600">{{ t('topics.detail.notFound') }}</p>
        <RouterLink to="/topics" class="vt-btn vt-btn-primary">{{ t('topics.detail.backToList') }}</RouterLink>
      </div>
    </div>

    <div v-else class="pb-vt-16">
      <div class="mx-auto px-4 text-center">
        <div class="mx-auto h-16 w-16 animate-spin rounded-full border-b-2 border-jade-green" />
        <p class="mt-4 text-gray-600">{{ t('topics.list.loading') }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.topic-detail-page {
  min-height: 100vh;
  padding-top: calc(var(--spacing-vt-navbar-overlap) + var(--spacing-vt-16));
  background: var(--color-vt-topic-bg);
}

@media (min-width: 40rem) {
  .topic-detail-page {
    padding-top: calc(var(--spacing-vt-navbar-overlap-sm) + var(--spacing-vt-16));
  }
}
</style>
