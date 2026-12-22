<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { useLocaleStore } from '@/stores/locale.store'
import { splitByQuery } from '@/utils/search-highlight'
import { SEARCH_RESULT_KIND } from '@/types/content'
import type { IconName } from '@/components/base/BaseIcon.vue'
import type { SearchResult, SearchResultKind } from '@/types/content'

interface Props {
  searchResult: SearchResult
  /** Text to highlight in the title; empty for suggestions. */
  highlightQuery?: string
  isActive?: boolean
}

const { searchResult, highlightQuery = '', isActive = false } = defineProps<Props>()

const KIND_ICONS: Record<SearchResultKind, IconName> = {
  game: 'gamepad',
  video: 'video',
  wallpaper: 'image',
  other: 'grid'
}

const localeStore = useLocaleStore()

const hasThumbnailFailed = shallowRef(false)

const titleSegments = computed(() => splitByQuery(searchResult.title, highlightQuery))
const hasThumbnail = computed(() => searchResult.thumbnailUrl !== '' && !hasThumbnailFailed.value)
const kindLabel = computed(() => {
  switch (searchResult.kind) {
    case SEARCH_RESULT_KIND.Game:
      return localeStore.t('search_kind_game', 'Game')
    case SEARCH_RESULT_KIND.Video:
      return localeStore.t('search_kind_video', 'Video')
    case SEARCH_RESULT_KIND.Wallpaper:
      return localeStore.t('search_kind_wallpaper', 'Wallpaper')
    default:
      return ''
  }
})

watch(
  () => searchResult.thumbnailUrl,
  () => {
    hasThumbnailFailed.value = false
  }
)
</script>

<template>
  <div class="content-search-row" :class="{ 'content-search-row--active': isActive }">
    <span
      class="content-search-row__thumb"
      :class="`content-search-row__thumb--${searchResult.kind}`"
    >
      <img
        v-if="hasThumbnail"
        class="content-search-row__image"
        :src="searchResult.thumbnailUrl"
        alt=""
        loading="lazy"
        @error="hasThumbnailFailed = true"
      />
      <BaseIcon v-else :name="KIND_ICONS[searchResult.kind]" />
    </span>
    <span class="content-search-row__text">
      <span class="content-search-row__title">
        <template v-for="titleSegment in titleSegments" :key="titleSegment.start">
          <mark v-if="titleSegment.isMatch" class="content-search-row__match">{{
            titleSegment.text
          }}</mark>
          <template v-else>{{ titleSegment.text }}</template>
        </template>
      </span>
      <span v-if="kindLabel" class="content-search-row__kind">{{ kindLabel }}</span>
    </span>
  </div>
</template>

<style scoped>
.content-search-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  color: var(--color-text);
  cursor: pointer;
}

.content-search-row--active {
  background: var(--color-primary-soft);
}

.content-search-row__thumb {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: var(--size-search-thumb);
  height: var(--size-search-thumb);
  overflow: hidden;
  border-radius: var(--radius-md);
  background: linear-gradient(135deg, var(--color-primary), var(--color-primary-strong));
  color: var(--color-primary-contrast);
}

.content-search-row__thumb--video {
  background: linear-gradient(135deg, var(--color-aurora-teal), var(--color-primary-strong));
}

.content-search-row__thumb--wallpaper {
  background: linear-gradient(135deg, var(--color-aurora-lime), var(--color-primary));
}

.content-search-row__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.content-search-row__text {
  display: grid;
  min-width: 0;
}

.content-search-row__title {
  overflow: hidden;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.content-search-row__match {
  padding: 0 1px;
  border-radius: var(--radius-xs);
  background: var(--color-search-match);
  color: inherit;
  font-weight: var(--font-weight-bold);
}

.content-search-row__kind {
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
}
</style>
