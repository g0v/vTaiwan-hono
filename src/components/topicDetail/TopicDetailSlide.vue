<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import UiIconWrapper from '../ui/UiIconWrapper.vue'
import type { TopicPost } from '../../lib/topic-history'
import { getTopicIntroduction } from '../../lib/topic-introduction'

const props = defineProps<{
  post: TopicPost
}>()

const { t } = useI18n()

const introduction = computed(() => getTopicIntroduction(props.post))
</script>

<template>
  <div class="topic-slide">
    <div class="px-vt-4">
      <div class="mx-auto max-w-5xl">
        <h2 class="mb-vt-4 flex items-center justify-center gap-vt-2 font-vt-serif text-vt-xl font-bold">
          <UiIconWrapper name="info" :size="20" type="primary" />
          {{ t('topics.detail.introduction') }}
        </h2>

        <div class="grid gap-vt-4 lg:grid-cols-2">
          <div class="min-w-0 rounded-vt-2xl bg-vt-bg-1" :class="introduction.src ? 'p-vt-4 shadow-vt-lg' : 'self-start p-vt-8 text-center text-vt-fg-3'">
            <iframe
              v-if="introduction.src"
              :src="introduction.src"
              :sandbox="introduction.sandbox"
              :title="t('topics.detail.introduction')"
              class="topic-slide-frame"
              loading="lazy"
              referrerpolicy="strict-origin-when-cross-origin"
              allowfullscreen
            />
            <div v-else>
              {{ t('topics.detail.noSlide') }}
            </div>
          </div>

          <div class="min-w-0 rounded-vt-2xl bg-vt-bg-1 p-vt-6 shadow-vt-lg">
            <div class="h-full max-h-96 overflow-auto text-vt-base leading-relaxed text-vt-fg-2">
              <div v-if="introduction.info" v-html="introduction.info" class="topic-slide-prose max-w-none" />
              <div v-else class="text-center text-vt-fg-3">
                {{ t('topics.detail.noInfo') }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.topic-slide-frame {
  display: block;
  width: 100%;
  aspect-ratio: 9 / 8;
  min-height: 280px;
  border: none;
  border-radius: var(--radius-vt-xl);
}

.topic-slide-prose :deep(h1) {
  margin-bottom: 1rem;
  font-size: 1.5rem;
  font-weight: 700;
}

.topic-slide-prose :deep(h2) {
  margin-bottom: 0.75rem;
  font-size: 1.25rem;
  font-weight: 700;
}

.topic-slide-prose :deep(h3) {
  margin-bottom: 0.5rem;
  font-size: 1.125rem;
  font-weight: 700;
}

.topic-slide-prose :deep(p) {
  margin-bottom: 1rem;
  line-height: 1.625;
}

.topic-slide-prose :deep(ul) {
  margin-bottom: 1rem;
  list-style: disc inside;
}

.topic-slide-prose :deep(ol) {
  margin-bottom: 1rem;
  list-style: decimal inside;
}

.topic-slide-prose :deep(li) {
  margin-bottom: 0.25rem;
}

.topic-slide-prose :deep(a) {
  color: var(--color-vt-jade-green, #008888);
  text-decoration: underline;
}

.topic-slide-prose :deep(strong) {
  font-weight: 700;
}

.topic-slide-prose :deep(em) {
  font-style: italic;
}
</style>
