<script setup lang="ts">
import {
  Combobox,
  ComboboxInput,
  ComboboxLabel,
  ComboboxOption,
  ComboboxOptions
} from '@headlessui/vue'
import { onClickOutside, onKeyStroke } from '@vueuse/core'
import { storeToRefs } from 'pinia'
import { computed, shallowRef, useTemplateRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import BaseIcon from '@/components/base/BaseIcon.vue'
import BaseSkeleton from '@/components/base/BaseSkeleton.vue'
import { useContentDetailRoute } from '@/composables/useContentDetailRoute'
import { useContentSearch } from '@/composables/useContentSearch'
import { useRecentSearches } from '@/composables/useRecentSearches'
import { useCatalogStore } from '@/stores/catalog.store'
import { useContentPreviewsStore } from '@/stores/content-previews.store'
import { useContentSearchStore } from '@/stores/content-search.store'
import { useLocaleStore } from '@/stores/locale.store'
import ContentSearchRow from './ContentSearchRow.vue'
import type { SearchResult } from '@/types/content'

interface Props {
  /** `dropdown`: header box with a floating panel (desktop). `page`: full-screen search (phones). */
  layout?: 'dropdown' | 'page'
}

const { layout = 'dropdown' } = defineProps<Props>()

const emit = defineEmits<{
  resultSelected: []
  cancel: []
}>()

/** Placeholder rows while results load; fixed keys because the rows have no data. */
const SKELETON_ROW_KEYS = ['first', 'second', 'third']

const router = useRouter()
const localeStore = useLocaleStore()
const catalogStore = useCatalogStore()
const contentPreviewsStore = useContentPreviewsStore()
const contentSearchStore = useContentSearchStore()
const { trendingItems, isLoadingTrending } = storeToRefs(catalogStore)
const {
  searchQuery,
  searchResults,
  isSearching,
  hasSearchQuery,
  hasSearchCompleted,
  errorMessage,
  clearSearch
} = useContentSearch()
const { recentSearches, addRecentSearch, clearRecentSearches } = useRecentSearches()
const { contentDetailLocation } = useContentDetailRoute()

const searchRoot = useTemplateRef<HTMLElement>('searchRoot')
const isFocused = shallowRef(false)

const isPage = computed(() => layout === 'page')
const isPanelOpen = computed(() => isPage.value || isFocused.value)
const searchPlaceholder = computed(() =>
  localeStore.t('search_services', 'Search games, videos and wallpapers…')
)
const isWaitingForResults = computed(
  () =>
    hasSearchQuery.value &&
    (isSearching.value || (!hasSearchCompleted.value && errorMessage.value === null))
)
const hasNoResults = computed(
  () => hasSearchCompleted.value && !isSearching.value && searchResults.value.length === 0
)
const hasTrendingItems = computed(() => trendingItems.value.length > 0)
const isLoadingSuggestions = computed(() => isLoadingTrending.value && !hasTrendingItems.value)
/** The keyboard hint only helps on desktop, and only when there's something to move through. */
const isKeyboardHintVisible = computed(
  () =>
    !isPage.value &&
    (hasSearchQuery.value
      ? !isWaitingForResults.value && searchResults.value.length > 0
      : hasTrendingItems.value)
)

watch(
  isPanelOpen,
  (isNowOpen) => {
    if (isNowOpen) void catalogStore.fetchTrendingItems()
  },
  { immediate: true }
)

function onSearchInput(event: Event): void {
  if (!(event.target instanceof HTMLInputElement)) return
  searchQuery.value = event.target.value
  // Esc closes the panel but leaves the box focused, so `focus` won't fire again: typing reopens it.
  isFocused.value = true
}

function onResultSelected(selectedResult: SearchResult | null): void {
  if (!selectedResult) return
  if (hasSearchQuery.value) addRecentSearch(searchQuery.value)
  // Like a tapped card: the dialog shows this item's name and subcategory while its details load.
  const selectedItem = contentSearchStore.findSearchableItem(selectedResult.id)
  if (selectedItem) contentPreviewsStore.rememberContentItem(selectedItem)
  void router.push(contentDetailLocation(selectedResult.id))
  isFocused.value = false
  clearSearch()
  emit('resultSelected')
}

function onRecentSearchSelected(recentSearch: string): void {
  searchQuery.value = recentSearch
}

function closePanel(): void {
  isFocused.value = false
  clearSearch()
}

onClickOutside(searchRoot, () => {
  if (!isPage.value) isFocused.value = false
})
onKeyStroke('Escape', () => {
  if (!isPage.value && isFocused.value) closePanel()
})
</script>

<template>
  <div ref="searchRoot" class="content-search" :class="`content-search--${layout}`" role="search">
    <Combobox nullable by="id" :model-value="null" @update:model-value="onResultSelected">
      <div class="content-search__bar">
        <div class="content-search__field">
          <ComboboxLabel class="visually-hidden">{{ searchPlaceholder }}</ComboboxLabel>
          <BaseIcon name="search" class="content-search__icon" />
          <ComboboxInput
            class="content-search__input"
            type="search"
            autocomplete="off"
            :autofocus="isPage"
            :placeholder="searchPlaceholder"
            :display-value="() => searchQuery"
            @change="onSearchInput"
            @focus="isFocused = true"
          />
        </div>
        <button v-if="isPage" type="button" class="content-search__cancel" @click="emit('cancel')">
          {{ localeStore.t('cancel', 'Cancel') }}
        </button>
      </div>

      <div v-if="isPanelOpen" class="content-search__panel">
        <template v-if="hasSearchQuery">
          <div v-if="isWaitingForResults" class="content-search__skeletons" aria-busy="true">
            <div
              v-for="skeletonKey in SKELETON_ROW_KEYS"
              :key="skeletonKey"
              class="content-search__skeleton-row"
            >
              <BaseSkeleton shape="block" class="content-search__skeleton-thumb" />
              <span class="content-search__skeleton-lines">
                <BaseSkeleton />
                <BaseSkeleton class="content-search__skeleton-short" />
              </span>
            </div>
          </div>
          <p v-else-if="errorMessage" class="content-search__status" role="alert">
            {{ errorMessage }}
          </p>
          <div v-else-if="hasNoResults" class="content-search__empty" aria-live="polite">
            <span class="content-search__empty-icon"><BaseIcon name="search" /></span>
            <strong>
              {{ localeStore.t('search_no_results', 'No results for') }} “{{ searchQuery.trim() }}”
            </strong>
            <p>
              {{
                localeStore.t('search_no_results_tip', 'Try a shorter word or check the spelling.')
              }}
            </p>
          </div>
          <ComboboxOptions v-else static as="ul" class="content-search__options">
            <ComboboxOption
              v-for="searchResult in searchResults"
              :key="searchResult.id"
              v-slot="{ active: isActive }"
              :value="searchResult"
              as="li"
            >
              <ContentSearchRow
                :search-result="searchResult"
                :highlight-query="searchQuery"
                :is-active="isActive"
              />
            </ComboboxOption>
          </ComboboxOptions>
        </template>

        <template v-else>
          <section v-if="recentSearches.length > 0" class="content-search__group">
            <header class="content-search__group-header">
              <h3 class="content-search__group-title">
                {{ localeStore.t('search_recent', 'Recent') }}
              </h3>
              <button type="button" class="content-search__clear" @click="clearRecentSearches">
                {{ localeStore.t('clear', 'Clear') }}
              </button>
            </header>
            <ul class="content-search__chips">
              <li v-for="recentSearch in recentSearches" :key="recentSearch">
                <button
                  type="button"
                  class="content-search__chip"
                  @click="onRecentSearchSelected(recentSearch)"
                >
                  <BaseIcon name="history" class="content-search__chip-icon" />
                  {{ recentSearch }}
                </button>
              </li>
            </ul>
          </section>

          <section v-if="hasTrendingItems || isLoadingSuggestions" class="content-search__group">
            <header class="content-search__group-header">
              <h3 class="content-search__group-title">
                {{ localeStore.t('search_trending', 'Trending') }}
              </h3>
            </header>
            <div v-if="isLoadingSuggestions" class="content-search__skeletons" aria-busy="true">
              <div
                v-for="skeletonKey in SKELETON_ROW_KEYS"
                :key="skeletonKey"
                class="content-search__skeleton-row"
              >
                <BaseSkeleton shape="block" class="content-search__skeleton-thumb" />
                <span class="content-search__skeleton-lines"><BaseSkeleton /></span>
              </div>
            </div>
            <ComboboxOptions v-else static as="ul" class="content-search__options">
              <ComboboxOption
                v-for="trendingItem in trendingItems"
                :key="trendingItem.id"
                v-slot="{ active: isActive }"
                :value="trendingItem"
                as="li"
              >
                <ContentSearchRow :search-result="trendingItem" :is-active="isActive" />
              </ComboboxOption>
            </ComboboxOptions>
          </section>
        </template>

        <footer v-if="isKeyboardHintVisible" class="content-search__hint" aria-hidden="true">
          <span
            ><kbd>↑</kbd><kbd>↓</kbd>{{ localeStore.t('search_hint_navigate', 'navigate') }}</span
          >
          <span><kbd>↵</kbd>{{ localeStore.t('search_hint_open', 'open') }}</span>
          <span><kbd>esc</kbd>{{ localeStore.t('search_hint_close', 'close') }}</span>
        </footer>
      </div>
    </Combobox>
  </div>
</template>

<style scoped>
.content-search {
  position: relative;
  width: 100%;
}

.content-search__bar {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.content-search__field {
  position: relative;
  flex: 1;
  min-width: 0;
}

.content-search__icon {
  position: absolute;
  inset-block-start: 50%;
  inset-inline-start: var(--space-4);
  color: var(--color-text-muted);
  transform: translateY(-50%);
  pointer-events: none;
}

.content-search__input {
  width: 100%;
  height: var(--size-touch-target);
  padding-inline: calc(var(--space-4) + var(--size-icon) + var(--space-3)) var(--space-4);
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: var(--font-size-sm);
  box-shadow: var(--shadow-sm);

  &:focus {
    border-color: var(--color-primary);
    outline: none;
  }
}

.content-search__cancel {
  padding: var(--space-2);
  border: none;
  background: transparent;
  color: var(--color-primary-strong);
  font: inherit;
  font-weight: var(--font-weight-bold);
  white-space: nowrap;
}

/* Desktop: the panel floats under the header box. */
.content-search--dropdown .content-search__panel {
  position: absolute;
  inset-block-start: calc(100% + var(--space-2));
  inset-inline: 0;
  z-index: var(--z-dropdown);
  max-height: var(--size-search-panel-max-height);
  overflow-y: auto;
  padding: var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-lg);
}

/* Phones: the field sits on top and the panel fills the page below it. */
.content-search--page {
  display: flex;
  flex-direction: column;
  height: 100%;

  & .content-search__bar {
    padding-block-end: var(--space-3);
    border-block-end: 1px solid var(--color-border);
  }

  & .content-search__input {
    height: var(--size-control-lg);
    border-color: var(--color-border);
    background: var(--color-surface-muted);
    font-size: var(--font-size-md);
    box-shadow: none;

    &:focus {
      border-color: var(--color-primary);
    }
  }

  & .content-search__panel {
    flex: 1;
    padding-block-start: var(--space-2);
    overflow-y: auto;
  }
}

.content-search__options {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.content-search__group {
  display: grid;
  gap: var(--space-1);

  & + & {
    margin-block-start: var(--space-3);
  }
}

.content-search__group-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-2) var(--space-3) var(--space-1);
}

.content-search__group-title {
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.content-search__clear {
  border: none;
  background: transparent;
  color: var(--color-primary-strong);
  font: inherit;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
}

.content-search__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
  padding: var(--space-1) var(--space-3) var(--space-2);
  list-style: none;
}

.content-search__chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border: none;
  border-radius: var(--radius-pill);
  background: var(--color-surface-muted);
  color: var(--color-text);
  font: inherit;
  font-size: var(--font-size-sm);

  &:hover {
    background: var(--color-primary-soft);
  }
}

.content-search__chip-icon {
  width: var(--font-size-md);
  height: var(--font-size-md);
  color: var(--color-text-muted);
}

.content-search__skeletons {
  display: grid;
  gap: var(--space-1);
}

.content-search__skeleton-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
}

.content-search__skeleton-thumb {
  flex-shrink: 0;
  width: var(--size-search-thumb);
  height: var(--size-search-thumb);
  border-radius: var(--radius-md);
}

.content-search__skeleton-lines {
  display: grid;
  flex: 1;
  gap: var(--space-2);
}

.content-search__skeleton-short {
  width: 40%;
}

.content-search__status {
  padding: var(--space-3) var(--space-4);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.content-search__empty {
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  padding: var(--space-8) var(--space-4);
  text-align: center;

  & strong {
    font-size: var(--font-size-md);
  }

  & p {
    max-width: 28ch;
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }
}

.content-search__empty-icon {
  display: grid;
  place-items: center;
  width: var(--size-app-icon-sm);
  height: var(--size-app-icon-sm);
  border-radius: 50%;
  background: var(--color-primary-soft);
  color: var(--color-primary-strong);
}

.content-search__hint {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
  margin-block-start: var(--space-2);
  padding: var(--space-2) var(--space-3) var(--space-1);
  border-block-start: 1px solid var(--color-border);
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);

  & kbd {
    display: inline-block;
    min-width: var(--space-5);
    margin-inline-end: var(--space-1);
    padding: 0 var(--space-1);
    border: 1px solid var(--color-border);
    border-block-end-width: 2px;
    border-radius: var(--radius-xs);
    background: var(--color-surface);
    color: var(--color-text);
    font-family: inherit;
    text-align: center;
  }
}
</style>
