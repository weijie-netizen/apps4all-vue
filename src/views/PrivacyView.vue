<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import BaseSafeHtml from '@/components/base/BaseSafeHtml.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import { usePageTitle } from '@/composables/usePageTitle'
import { useLocaleStore } from '@/stores/locale.store'

const localeStore = useLocaleStore()
// The policy comes with the language's own file (`privacy_policy`), so there's nothing to load.
const { privacyPolicy } = storeToRefs(localeStore)
// Desktop shows the copyright at the bottom of every page instead (in the layout).
const isDesktop = useMediaQuery('(min-width: 1024px)')

const pageTitle = computed(() => localeStore.t('privacy', 'Privacy Policy'))

usePageTitle(pageTitle)
</script>

<template>
  <article class="privacy-view">
    <h1 class="privacy-view__title">{{ pageTitle }}</h1>
    <BaseSafeHtml class="privacy-view__content" :html="privacyPolicy" />
    <AppFooter v-if="!isDesktop" variant="bar" />
  </article>
</template>

<style scoped>
.privacy-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  max-width: 150ch;
  padding: var(--space-6);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.privacy-view__title {
  color: var(--color-primary);
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  text-transform: uppercase;
}

.privacy-view__content {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  line-height: var(--line-height-base);

  & :deep(h1),
  & :deep(h2),
  & :deep(h3),
  & :deep(.mobiTitle) {
    margin: var(--space-6) 0 var(--space-2);
    color: var(--color-text);
    font-size: var(--font-size-lg);
  }

  & :deep(p),
  & :deep(li) {
    margin-bottom: var(--space-2);
  }

  & :deep(a) {
    color: var(--color-text);
    font-weight: var(--font-weight-bold);
    text-decoration: underline;
  }

  & :deep(ul) {
    margin: var(--space-3) 0;
    padding-inline-start: var(--space-8);
    list-style: disc;
  }

  & :deep(li) {
    margin-bottom: var(--space-1);
  }
}
</style>
