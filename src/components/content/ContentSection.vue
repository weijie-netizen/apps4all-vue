<script setup lang="ts">
import { useId } from 'vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { useLocaleStore } from '@/stores/locale.store'
import ContentGrid from './ContentGrid.vue'
import type { RouteLocationRaw } from 'vue-router'
import type { ContentItem } from '@/types/content'

interface Props {
  title: string
  contentItems: ContentItem[]
  viewMoreLocation?: RouteLocationRaw | null
  isLoading?: boolean
  errorMessage?: string | null
  layout?: 'grid' | 'row'
  skeletonCount?: number
}

const {
  title,
  contentItems,
  viewMoreLocation = null,
  isLoading = false,
  errorMessage = null,
  layout = 'grid',
  skeletonCount = 6
} = defineProps<Props>()

defineSlots<{
  /** Controls between the heading and the cards, e.g. the Mobile / Desktop Wallpapers buttons. */
  toolbar?(): unknown
}>()

const localeStore = useLocaleStore()
const headingId = useId()
</script>

<template>
  <section class="content-section" :aria-labelledby="headingId">
    <header class="content-section__header">
      <h2 :id="headingId" class="content-section__title">{{ title }}</h2>
      <RouterLink v-if="viewMoreLocation" :to="viewMoreLocation" class="content-section__more">
        {{ localeStore.t('view_more', 'View more') }}
        <BaseIcon name="arrow-forward" class="content-section__more-icon" />
      </RouterLink>
    </header>
    <slot name="toolbar" />
    <ContentGrid
      :content-items="contentItems"
      :is-loading="isLoading"
      :error-message="errorMessage"
      :layout="layout"
      :skeleton-count="skeletonCount"
    />
  </section>
</template>

<style scoped>
.content-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.content-section__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.content-section__title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  text-transform: capitalize;
}

.content-section__more {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-pill);
  color: var(--color-primary-strong);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  text-decoration: none;
  white-space: nowrap;

  &:hover {
    background: var(--color-primary-soft);
  }
}

.content-section__more-icon {
  width: var(--font-size-md);
  height: var(--font-size-md);
}

@media (min-width: 1024px) {
  .content-section__title {
    font-size: var(--font-size-xl);
  }
}
</style>
