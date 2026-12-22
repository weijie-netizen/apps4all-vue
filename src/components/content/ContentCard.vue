<script setup lang="ts">
import { computed } from 'vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { useContentDetailRoute } from '@/composables/useContentDetailRoute'
import { useContentPreviewsStore } from '@/stores/content-previews.store'
import { useLocaleStore } from '@/stores/locale.store'
import type { ContentItem } from '@/types/content'

interface Props {
  contentItem: ContentItem
}

const { contentItem } = defineProps<Props>()

const localeStore = useLocaleStore()
const { rememberContentItem } = useContentPreviewsStore()
const { contentDetailLocation } = useContentDetailRoute()

const subcategoryTitle = computed(() =>
  contentItem.subcategory
    ? localeStore.translateSubcategory(contentItem.subcategory, contentItem.subcategoryTitles)
    : ''
)
</script>

<template>
  <!-- Only the View link opens the detail dialog; the rest of the card isn't clickable. -->
  <article class="content-card">
    <img
      class="content-card__icon"
      :src="contentItem.iconUrl"
      :alt="contentItem.title"
      loading="lazy"
      decoding="async"
    />
    <div class="content-card__body">
      <h3 class="content-card__title">{{ contentItem.title }}</h3>
      <div class="content-card__meta">
        <span v-if="subcategoryTitle" class="content-card__subcategory">
          {{ subcategoryTitle }}
        </span>
        <RouterLink
          :to="contentDetailLocation(contentItem.id)"
          class="content-card__action"
          @click="rememberContentItem(contentItem)"
        >
          {{ localeStore.t('view', 'View') }}
          <span class="visually-hidden">{{ contentItem.title }}</span>
          <BaseIcon name="arrow-forward" class="content-card__action-icon" />
        </RouterLink>
      </div>
    </div>
  </article>
</template>

<style scoped>
/*
 * position: relative keeps the View link's hidden screen-reader text inside the card. Without it
 * that text is placed against the page, escapes the home rows' sideways scrolling, and makes the
 * whole page wider than the phone.
 */
.content-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-4);
  height: 100%;
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-sm);
}

.content-card__icon {
  flex-shrink: 0;
  width: var(--size-app-icon-md);
  height: var(--size-app-icon-md);
  border-radius: var(--radius-lg);
  object-fit: cover;
  background: var(--color-surface-muted);
}

.content-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.content-card__title {
  display: -webkit-box;
  overflow: hidden;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-medium);
  line-height: var(--line-height-tight);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.content-card__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.content-card__subcategory {
  min-width: 0;
  overflow: hidden;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* The card's only way into the detail dialog. */
.content-card__action {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-1);
  min-height: var(--size-control-sm);
  margin-inline-start: auto;
  padding: var(--space-1) var(--space-4);
  border-radius: var(--radius-pill);
  background: var(--color-primary-soft);
  color: var(--color-primary-strong);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  text-decoration: none;
  transition:
    background-color var(--duration-fast) var(--easing-standard),
    color var(--duration-fast) var(--easing-standard);

  &:hover {
    background: var(--color-primary);
    color: var(--color-primary-contrast);
  }
}

.content-card__action-icon {
  width: var(--font-size-md);
  height: var(--font-size-md);
}
</style>
