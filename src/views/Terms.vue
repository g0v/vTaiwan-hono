<template>
  <main>
    <div class="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <div class="policy-body rounded-lg bg-white p-6 shadow-md sm:p-8">
        <h1 class="mb-8 text-center text-3xl font-bold">{{ $t('terms.title') }}</h1>

        <section class="mb-8">
          <h2 class="mb-4 text-2xl font-semibold">{{ $t('terms.introduction.title') }}</h2>
          <p class="mb-4">{{ $t('terms.introduction.content') }}</p>
        </section>

        <section class="mb-8">
          <h2 class="mb-4 text-2xl font-semibold">{{ $t('terms.acceptance.title') }}</h2>
          <p class="mb-4">{{ $t('terms.acceptance.content') }}</p>
        </section>

        <section class="mb-8">
          <h2 class="mb-4 text-2xl font-semibold">{{ $t('terms.account.title') }}</h2>
          <p class="mb-4">{{ $t('terms.account.content') }}</p>
          <div class="mb-4 border-l-4 border-yellow-400 bg-yellow-50 p-4">
            <p class="font-semibold text-yellow-800">{{ $t('terms.account.highlight') }}</p>
          </div>
          <ul class="mb-4 list-disc pl-6">
            <li>{{ $t('terms.account.item1') }}</li>
            <li>{{ $t('terms.account.item2') }}</li>
            <li>{{ $t('terms.account.item3') }}</li>
          </ul>
        </section>

        <section class="mb-8">
          <h2 class="mb-4 text-2xl font-semibold">{{ $t('terms.videoService.title') }}</h2>
          <p class="mb-4">{{ $t('terms.videoService.content') }}</p>
          <div class="mb-4 border-l-4 border-blue-400 bg-blue-50 p-4">
            <p class="font-semibold text-blue-800">{{ $t('terms.videoService.highlight') }}</p>
          </div>
        </section>

        <section class="mb-8">
          <h2 class="mb-4 text-2xl font-semibold">{{ $t('terms.transcriptionService.title') }}</h2>
          <p class="mb-4">{{ $t('terms.transcriptionService.content') }}</p>
          <div class="mb-4 border-l-4 border-green-400 bg-green-50 p-4">
            <p class="font-semibold text-green-800">{{ $t('terms.transcriptionService.highlight') }}</p>
          </div>
          <ul class="mb-4 list-disc pl-6">
            <li>{{ $t('terms.transcriptionService.item1') }}</li>
            <li>{{ $t('terms.transcriptionService.item2') }}</li>
            <li>{{ $t('terms.transcriptionService.item3') }}</li>
          </ul>
        </section>

        <section class="mb-8">
          <h2 class="mb-4 text-2xl font-semibold">{{ $t('terms.contentLicense.title') }}</h2>
          <p class="mb-4">{{ $t('terms.contentLicense.content') }}</p>
          <div class="mb-4 border-l-4 border-purple-400 bg-purple-50 p-4">
            <p class="font-semibold text-purple-800">{{ $t('terms.contentLicense.highlight') }}</p>
          </div>
          <p class="mb-4">{{ $t('terms.contentLicense.details') }}</p>
        </section>

        <section class="mb-8">
          <h2 class="mb-4 text-2xl font-semibold">{{ $t('terms.userConduct.title') }}</h2>
          <p class="mb-4">{{ $t('terms.userConduct.content') }}</p>
          <ul class="mb-4 list-disc pl-6">
            <li>{{ $t('terms.userConduct.item1') }}</li>
            <li>{{ $t('terms.userConduct.item2') }}</li>
            <li>{{ $t('terms.userConduct.item3') }}</li>
            <li>{{ $t('terms.userConduct.item4') }}</li>
          </ul>
        </section>

        <section class="mb-8">
          <h2 class="mb-4 text-2xl font-semibold">{{ $t('terms.disclaimer.title') }}</h2>
          <p class="mb-4">{{ $t('terms.disclaimer.content') }}</p>
        </section>

        <section class="mb-8">
          <h2 class="mb-4 text-2xl font-semibold">{{ $t('terms.modifications.title') }}</h2>
          <p class="mb-4">{{ $t('terms.modifications.content') }}</p>
        </section>

        <section class="mb-8">
          <h2 class="mb-4 text-2xl font-semibold">{{ $t('terms.contact.title') }}</h2>
          <p class="mb-4">{{ $t('terms.contact.content') }}</p>
          <div class="rounded-lg bg-gray-50 p-4">
            <p>
              <strong>{{ $t('terms.contact.email') }}：</strong> info@vtaiwan.tw
            </p>
            <p>
              <strong>{{ $t('terms.contact.github') }}：</strong>
              <a href="https://github.com/g0v/vTaiwan-hono" class="text-blue-600 underline hover:text-blue-800" target="_blank" rel="noopener noreferrer">https://github.com/g0v/vTaiwan-hono</a>
            </p>
          </div>
        </section>

        <section class="mb-8">
          <h2 class="mb-4 text-2xl font-semibold">{{ $t('terms.effectiveDate.title') }}</h2>
          <p class="mb-4">{{ $t('terms.effectiveDate.content') }}</p>
          <p class="text-sm text-gray-600">{{ $t('terms.effectiveDate.lastUpdated') }}</p>
        </section>

        <div class="mt-8 text-center">
          <RouterLink to="/" class="vt-btn vt-btn-primary !text-white">{{ $t('terms.backToHome') }}</RouterLink>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
.policy-body h2 {
  color: #111827;
}
.policy-body p {
  color: #374151;
  line-height: 1.75;
}
.policy-body ul {
  color: #374151;
}
.policy-body li {
  margin-bottom: 0.5rem;
}
</style>
