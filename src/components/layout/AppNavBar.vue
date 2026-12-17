<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ChevronDown } from 'lucide-vue-next'
import AppLanguageSwitcher from './AppLanguageSwitcher.vue'
import UiUserAvatar from '../ui/UiUserAvatar.vue'
import { adminNavLink, navLinks as links } from '../../router/nav-links'

interface AuthenticatedUser {
  displayName: string | null
  photoURL: string | null
}

const props = withDefaults(
  defineProps<{
    current?: string
    user?: AuthenticatedUser | null
    isAdmin?: boolean
  }>(),
  {
    current: '',
    user: null,
    isAdmin: false,
  }
)

const emit = defineEmits<{ 'show-login': []; logout: [] }>()
const route = useRoute()
const { t } = useI18n()
const mobileOpen = ref(false)
const mobileAccountOpen = ref(false)

// 導覽連結對齊至 vue.vTaiwan-neo 專案項目；label 由 i18n 提供（資料源自 nav-links.ts）

const activeKey = computed(() => props.current ?? '')
const profileName = computed(() => props.user?.displayName || t('common.profile'))
const profilePhotoUrl = computed(() => props.user?.photoURL)

const { locale } = useI18n()
const isJapanese = computed(() => locale.value === 'ja')
const isChinese = computed(() => locale.value.includes('zh'))
const isFrench = computed(() => locale.value === 'fr')

watch(
  () => route.fullPath,
  () => {
    closeMobileMenus()
  }
)

function closeMobileMenus() {
  mobileOpen.value = false
  mobileAccountOpen.value = false
}

function toggleMobileMenu() {
  mobileOpen.value = !mobileOpen.value
  mobileAccountOpen.value = false
}

function toggleMobileAccountMenu() {
  mobileAccountOpen.value = !mobileAccountOpen.value
  mobileOpen.value = false
}

function logout() {
  emit('logout')
  closeMobileMenus()
}

function showLogin() {
  emit('show-login')
  closeMobileMenus()
}
</script>

<template>
  <header class="sticky top-0 z-50 px-3 pt-3 font-sans sm:px-6 sm:pt-4">
    <div
      class="vt-glass vt-glass--navbar relative z-20 mx-auto flex h-[72px] max-w-6xl items-center justify-between pr-3 pl-6 backdrop-blur-vt-navbar backdrop-saturate-vt-navbar"
      :class="{ 'max-w-7xl': !isChinese }"
    >
      <RouterLink to="/" class="flex shrink-0 items-center" :aria-label="t('header.home')">
        <img :src="'/assets/vtaiwan-logo.svg'" alt="vTaiwan" class="h-7 w-auto" />
      </RouterLink>

      <!-- 桌面導覽 -->
      <nav class="hidden items-center gap-0.5 xl:flex" :class="isJapanese || isFrench ? 'text-xs' : isChinese ? 'text-md' : 'text-sm'">
        <RouterLink
          v-for="l in links"
          :key="l.key"
          :to="l.href"
          class="relative rounded-full py-2 whitespace-nowrap transition-colors hover:bg-vt-gray-100"
          :class="[isFrench ? 'px-2.5' : 'px-3.5', activeKey === l.key ? 'text-democratic-red' : 'text-vt-gray-800']"
        >
          {{ t(l.labelKey) }}
          <span v-if="activeKey === l.key" class="absolute -bottom-px left-1/2 h-[5px] w-[5px] -translate-x-1/2 rounded-full bg-democratic-red" />
        </RouterLink>
      </nav>

      <div class="flex items-center gap-1 text-[13px]">
        <AppLanguageSwitcher />
        <!-- 行動裝置漢堡按鈕 -->
        <button
          type="button"
          class="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-vt-gray-100 xl:hidden"
          :aria-expanded="mobileOpen"
          :aria-label="t('header.openMenu')"
          @click="toggleMobileMenu"
        >
          <svg v-if="!mobileOpen" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
          <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <button
          v-if="user"
          type="button"
          class="inline-flex items-center rounded-vt-full sm:hidden"
          :aria-expanded="mobileAccountOpen"
          aria-haspopup="menu"
          :aria-label="t('header.openAccountMenu')"
          @click="toggleMobileAccountMenu"
        >
          <UiUserAvatar :src="profilePhotoUrl" :alt="profileName" class="h-9 w-9 shrink-0 rounded-vt-full border border-vt-border" />
          <ChevronDown aria-hidden="true" class="h-3 w-3 shrink-0 text-vt-fg-2 transition-transform" :class="mobileAccountOpen ? 'rotate-180' : ''" />
        </button>
        <span class="hidden h-5 w-px bg-vt-border sm:block" />
        <RouterLink v-if="user" to="/profile" class="hidden items-center gap-2 rounded-full px-2 py-1 transition-colors hover:bg-vt-bg-2 sm:inline-flex" :title="t('common.profile')">
          <UiUserAvatar :src="profilePhotoUrl" :alt="profileName" class="h-8 w-8 rounded-vt-full border border-vt-border" />
          <span class="hidden max-w-24 truncate text-vt-sm text-vt-fg-1 xl:block">{{ profileName }}</span>
        </RouterLink>
        <button
          v-else
          type="button"
          class="hidden rounded-full bg-ink px-4 py-2 font-medium whitespace-nowrap text-vt-fg-inverse transition-colors hover:bg-democratic-red sm:inline-flex"
          @click="showLogin"
        >
          {{ t('common.registerLogin') }}
        </button>
      </div>
    </div>

    <div v-if="mobileOpen || mobileAccountOpen" class="fixed inset-0 z-10" aria-hidden="true" @click="closeMobileMenus" @touchmove.prevent @wheel.prevent />

    <div v-if="mobileAccountOpen && user" class="absolute right-0 z-20 mt-vt-2 w-full px-3 sm:hidden">
      <div
        class="mobile-account-menu vt-glass vt-glass--navbar relative z-10 ml-auto w-56 p-vt-2 backdrop-blur-vt-navbar backdrop-saturate-vt-navbar"
        role="menu"
        :aria-label="t('header.openAccountMenu')"
      >
        <RouterLink
          to="/profile"
          class="flex items-center rounded-vt-xl px-vt-3 py-vt-2 text-vt-sm transition-colors hover:bg-vt-bg-2"
          :class="activeKey === 'profile' ? 'text-democratic-red' : 'text-vt-fg-1'"
          role="menuitem"
          @click="closeMobileMenus"
        >
          {{ t('common.profile') }}
        </RouterLink>
        <RouterLink
          v-if="isAdmin"
          :to="adminNavLink.href"
          class="flex items-center rounded-vt-xl px-vt-3 py-vt-2 text-vt-sm transition-colors hover:bg-vt-bg-2"
          :class="activeKey === adminNavLink.key ? 'text-democratic-red' : 'text-vt-fg-1'"
          role="menuitem"
          @click="closeMobileMenus"
        >
          {{ t(adminNavLink.labelKey) }}
        </RouterLink>
        <div class="my-vt-1 h-px bg-vt-border" role="separator" />
        <button type="button" class="flex w-full items-center rounded-vt-xl px-vt-3 py-vt-2 text-left text-vt-sm text-vt-fg-2 transition-colors hover:bg-vt-bg-2" role="menuitem" @click="logout">
          {{ t('common.logout') }}
        </button>
      </div>
    </div>

    <!-- 行動選單面板 -->
    <div v-if="mobileOpen" class="absolute left-0 z-20 w-full px-3 sm:px-6 xl:hidden">
      <div
        class="mobile-menu-panel vt-glass vt-glass--navbar relative z-10 mx-auto mt-2 max-w-6xl overflow-y-auto p-2.5 backdrop-blur-vt-navbar backdrop-saturate-vt-navbar"
        @touchmove.stop
        @wheel.stop
      >
        <RouterLink
          v-for="l in links"
          :key="l.key"
          :to="l.href"
          class="flex items-center justify-between rounded-xl px-3.5 py-1.5 transition-colors hover:bg-vt-gray-100"
          :class="activeKey === l.key ? 'text-democratic-red' : 'text-vt-gray-800'"
          @click="closeMobileMenus"
        >
          {{ t(l.labelKey) }}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" class="opacity-40">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </RouterLink>
        <div class="my-1.5 h-px bg-vt-border" />
        <div class="flex gap-2 px-1.5 pt-2 pb-1.5">
          <AppLanguageSwitcher block drop-up class="flex-1" />
          <button
            v-if="!user"
            type="button"
            class="inline-flex flex-1 items-center justify-center rounded-full bg-ink px-3 py-3 text-vt-fg-inverse transition-colors hover:bg-democratic-red"
            :class="isJapanese ? 'text-xs' : isChinese ? 'text-md' : 'text-sm'"
            @click="showLogin"
          >
            {{ t('common.registerLogin') }}
          </button>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.mobile-menu-panel {
  max-height: calc(100dvh - var(--spacing-vt-navbar-overlap) - var(--spacing-vt-2));
  overscroll-behavior: contain;
}

@media (min-width: 40rem) {
  .mobile-menu-panel {
    max-height: calc(100dvh - var(--spacing-vt-navbar-overlap-sm) - var(--spacing-vt-2));
  }
}
</style>
