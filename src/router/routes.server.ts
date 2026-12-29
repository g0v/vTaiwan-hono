// 以靜態匯入定義頁面、別名與未完成路由。
import type { RouteRecordRaw } from 'vue-router'
import HomeView from '../views/Home.vue'
import AboutView from '../views/About.vue'
import WordView from '../views/Word.vue'
import HundredChartView from '../views/HundredChart.vue'
import NotFoundView from '../views/NotFound.vue'
import PrivacyView from '../views/Privacy.vue'
import TermsView from '../views/Terms.vue'
import TopicsView from '../views/TopicsView.vue'
import TopicDetailView from '../views/TopicDetailView.vue'
import PolisView from '../views/PolisView.vue'
import ProfileView from '../views/ProfileView.vue'
import BlogsView from '../views/Blogs.vue'
import MastodonView from '../views/Mastodon.vue'
import NewslettersView from '../views/Newsletters.vue'
import NewsletterDetailView from '../views/NewsletterDetail.vue'
import ContributorsView from '../views/ContributorsView.vue'
import FaqView from '../views/FaqView.vue'
import JitsiView from '../views/JitsiView.vue'
import cfRealtimeMeetingView from '../views/cfRealtimeMeetingView.vue'
import MeetupsView from '../views/MeetupsView.vue'
import TranscriptionDetailView from '../views/TranscriptionDetailView.vue'
import TranscriptionsView from '../views/TranscriptionsView.vue'
import ContactView from '../views/ContactView.vue'
import ProposeView from '../views/ProposeView.vue'
import AdminView from '../views/AdminView.vue'
import AuthErrorView from '../views/AuthErrorView.vue'

const placeholderPaths = ['/404']

// SSR 與 client 共用的路由表：一律靜態載入元件。
// SSR 每個請求需直接產生首屏；client 也用同一份靜態表，確保 hydration 與 SSR 完全一致（lazy import 會造成 hydration mismatch）。
export const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: HomeView, meta: { status: 200 } },
  { path: '/about', name: 'about', component: AboutView, meta: { status: 200 } },
  { path: '/intro', name: 'intro', component: AboutView, meta: { status: 200 } },
  {
    path: '/word/:w',
    name: 'word',
    component: WordView,
    props: route => ({ word: String(route.params.w ?? '') }),
    meta: { status: 200 },
  },
  { path: '/hundred', name: 'hundred', component: HundredChartView, meta: { status: 200 } },
  { path: '/privacy', name: 'privacy', component: PrivacyView, meta: { status: 200 } },
  { path: '/terms', name: 'terms', component: TermsView, meta: { status: 200 } },
  { path: '/topics', name: 'topics', component: TopicsView, meta: { status: 200 } },
  {
    path: '/topic/:id',
    name: 'topic',
    component: TopicDetailView,
    meta: { status: 200 },
  },
  { path: '/polis', name: 'polis', component: PolisView, meta: { status: 200 } },
  { path: '/profile', name: 'profile', component: ProfileView, meta: { status: 200 } },
  { path: '/blogs', name: 'blogs', component: BlogsView, meta: { status: 200 } },
  { path: '/mastodon', name: 'mastodon', component: MastodonView, meta: { status: 200 } },
  { path: '/newsletters', name: 'newsletters', component: NewslettersView, meta: { status: 200 } },
  {
    path: '/newsletters/:slug',
    name: 'newsletter-detail',
    component: NewsletterDetailView,
    meta: { status: 200 },
  },
  {
    path: '/contributors',
    name: 'contributors',
    component: ContributorsView,
    meta: { status: 200 },
  },
  { path: '/faq', name: 'faq', component: FaqView, meta: { status: 200 } },
  { path: '/how-to-use', redirect: '/faq' },
  { path: '/contact', name: 'contact', component: ContactView, meta: { status: 200 } },
  { path: '/contactus', redirect: '/contact' },
  { path: '/propose', name: 'propose', component: ProposeView, meta: { status: 200 } },
  { path: '/meetups', name: 'meetups', component: MeetupsView, meta: { status: 200 } },
  {
    path: '/transcriptions',
    name: 'transcriptions',
    component: TranscriptionsView,
    meta: { status: 200 },
  },
  {
    path: '/transcription_detail/:meeting_id',
    name: 'transcription-detail',
    component: TranscriptionDetailView,
    meta: { status: 200 },
  },
  // fitViewport：App 外框鎖成剛好一個可視畫面（100svh）並隱藏 Footer，頁面本身不捲動——
  // Jitsi 工具列貼齊螢幕底部，iframe 頂端也不會捲到 sticky NavBar 底下。
  { path: '/online-meeting', name: 'online-meeting', component: JitsiView, meta: { status: 200, fitViewport: true } },
  { path: '/temp-meeting', name: 'cfRealtimeMeetingView', component: cfRealtimeMeetingView, meta: { status: 200, fitViewport: true } },
  { path: '/jitsi', redirect: '/online-meeting' },
  { path: '/auth/error', name: 'auth-error', component: AuthErrorView, meta: { status: 200 } },
  // 管理員後台樣稿（偽資料 + localStorage）。robots.txt 已 disallow /admin。
  { path: '/admin', name: 'admin', component: AdminView, meta: { status: 200 } },
  ...placeholderPaths.map(path => ({
    path,
    name: `placeholder-${path.slice(1)}`,
    component: NotFoundView,
    meta: { status: 404 },
  })),
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: NotFoundView,
    meta: { status: 404 },
  },
]
