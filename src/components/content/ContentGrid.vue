<script setup lang="ts">
import { computed } from 'vue'
import BaseSkeleton from '@/components/base/BaseSkeleton.vue'
import { useLocaleStore } from '@/stores/locale.store'
import ContentCard from './ContentCard.vue'
import type { ContentItem } from '@/types/content'

interface Props {
  contentItems: ContentItem[]
  isLoading?: boolean
  errorMessage?: string | null
  /** `row`: two rows that scroll sideways on phones (home sections). `grid`: wraps on every screen. */
  layout?: 'grid' | 'row'
  skeletonCount?: number
}

const {
  contentItems,
  isLoading = false,
  errorMessage = null,
  layout = 'grid',
  skeletonCount = 6
} = defineProps<Props>()

const localeStore = useLocaleStore()

const skeletonKeys = computed(() =>
  Array.from({ length: skeletonCount }, (_, index) => `skeleton-${index}`)
)
const isShowingSkeletons = computed(() => isLoading && contentItems.length === 0)
const isEmpty = computed(() => !isLoading && !errorMessage && contentItems.length === 0)
</script>

<template>
  <p v-if="errorMessage" class="content-grid__message" role="alert">{{ errorMessage }}</p>
  <p v-else-if="isEmpty" class="content-grid__message">
    {{ localeStore.t('no_content', 'Nothing here yet. Check back soon!') }}
  </p>
  <ul v-else class="content-grid" :class="`content-grid--${layout}`" :aria-busy="isLoading">
    <template v-if="isShowingSkeletons">
      <li v-for="skeletonKey in skeletonKeys" :key="skeletonKey" class="content-grid__skeleton">
        <BaseSkeleton shape="block" />
      </li>
    </template>
    <template v-else>
      <li v-for="contentItem in contentItems" :key="contentItem.id" class="content-grid__item">
        <ContentCard :content-item="contentItem" />
      </li>
    </template>
  </ul>
</template>

<style scoped>
.content-grid {
  display: grid;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
  /* minmax(0, …), not 1fr: a plain 1fr column can't shrink below a card's natural width, which
     made the page 6px wider than a 320px phone. */
  grid-template-columns: minmax(0, 1fr);
}

/* Phones: two rows that scroll sideways together, like the two rows on desktop, so several
   sections still fit on one screen. Cards fill each column top to bottom. */
.content-grid--row {
  grid-template-columns: none;
  grid-template-rows: repeat(2, auto);
  grid-auto-flow: column;
  grid-auto-columns: 82%;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  padding-bottom: var(--space-2);

  /* A lone card would leave an empty second row and a stray gap under it. */
  &:has(> li:only-child) {
    grid-template-rows: auto;
  }

  & .content-grid__item,
  & .content-grid__skeleton {
    scroll-snap-align: start;
  }
}

.content-grid__skeleton {
  height: calc(var(--size-app-icon-md) + var(--space-6));
}

.content-grid__message {
  padding: var(--space-6);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-lg);
  color: var(--color-text-muted);
  text-align: center;
}

@media (min-width: 640px) {
  .content-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .content-grid--row {
    grid-template-rows: none;
    grid-auto-flow: row;
    grid-auto-columns: auto;
    overflow: visible;
  }
}

@media (min-width: 1280px) {
  .content-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
