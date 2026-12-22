<script setup lang="ts">
import { usePageTitle } from '@/composables/usePageTitle'
import { useLocaleStore } from '@/stores/locale.store'

const localeStore = useLocaleStore()

usePageTitle(() => localeStore.t('page_not_found', 'Page not found'))
</script>

<template>
  <section class="not-found-view">
    <p class="not-found-view__code">404</p>
    <h1 class="not-found-view__title">{{ localeStore.t('page_not_found', 'Page not found') }}</h1>
    <RouterLink :to="{ name: 'home' }" class="not-found-view__link">
      {{ localeStore.t('home', 'Home') }}
    </RouterLink>
  </section>
</template>

<style scoped>
.not-found-view {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
  padding: var(--space-12) var(--space-6);
  text-align: center;
}

.not-found-view__code {
  color: var(--color-primary);
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-black);
}

.not-found-view__title {
  font-size: var(--font-size-xl);
}

.not-found-view__link {
  padding: var(--space-3) var(--space-8);
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  color: var(--color-primary-contrast);
  font-weight: var(--font-weight-bold);
  text-decoration: none;
}
</style>
