import { watchDebounced } from '@vueuse/core'
import { storeToRefs } from 'pinia'
import { computed, shallowRef } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import { useContentSearchStore } from '@/stores/content-search.store'
import { useLocaleStore } from '@/stores/locale.store'
import { searchContentItems } from '@/utils/content-search'
import { SEARCH_RESULT_KIND } from '@/types/content'
import type { ContentItem, SearchResult, SearchResultKind } from '@/types/content'

/** Short, because matching runs in the browser; it only waits for a pause in typing. */
const SEARCH_DEBOUNCE_MS = 200
const MAX_SEARCH_RESULTS = 20

export interface ContentSearch {
  searchQuery: Ref<string>
  searchResults: Ref<SearchResult[]>
  isSearching: Ref<boolean>
  hasSearchQuery: ComputedRef<boolean>
  /** True once results for the current query arrived (used to show "no match"). */
  hasSearchCompleted: Ref<boolean>
  errorMessage: Ref<string | null>
  clearSearch: () => void
}

/**
 * Searches games, videos, wallpapers and any other category by name (or subcategory). The first
 * search loads every category's list; after that results appear as you type.
 */
export function useContentSearch(): ContentSearch {
  const contentSearchStore = useContentSearchStore()
  const localeStore = useLocaleStore()
  const { searchableItems } = storeToRefs(contentSearchStore)

  const searchQuery = shallowRef('')
  const searchResults = shallowRef<SearchResult[]>([])
  const isSearching = shallowRef(false)
  const hasSearchCompleted = shallowRef(false)
  const errorMessage = shallowRef<string | null>(null)

  const hasSearchQuery = computed(() => searchQuery.value.trim() !== '')

  async function runSearch(query: string): Promise<void> {
    hasSearchCompleted.value = false
    errorMessage.value = null
    if (query === '') {
      searchResults.value = []
      isSearching.value = false
      return
    }
    isSearching.value = true
    await contentSearchStore.fetchSearchableItems()
    // The user kept typing while the lists loaded: that newer search shows its own results.
    if (query !== searchQuery.value.trim()) return
    isSearching.value = false
    if (!contentSearchStore.hasLoadedSearchableItems) {
      errorMessage.value = contentSearchStore.errorMessage
      return
    }
    searchResults.value = searchContentItems(searchableItems.value, query, (contentItem) =>
      contentItem.subcategory
        ? localeStore.translateSubcategory(contentItem.subcategory, contentItem.subcategoryTitles)
        : ''
    )
      .slice(0, MAX_SEARCH_RESULTS)
      .map(toSearchResult)
    hasSearchCompleted.value = true
  }

  watchDebounced(searchQuery, (query) => void runSearch(query.trim()), {
    debounce: SEARCH_DEBOUNCE_MS
  })

  function clearSearch(): void {
    searchQuery.value = ''
    searchResults.value = []
    isSearching.value = false
    hasSearchCompleted.value = false
    errorMessage.value = null
  }

  return {
    searchQuery,
    searchResults,
    isSearching,
    hasSearchQuery,
    hasSearchCompleted,
    errorMessage,
    clearSearch
  }
}

function toSearchResult(contentItem: ContentItem): SearchResult {
  return {
    id: contentItem.id,
    title: contentItem.title,
    thumbnailUrl: contentItem.iconUrl,
    kind: resolveSearchResultKind(contentItem)
  }
}

function resolveSearchResultKind(contentItem: ContentItem): SearchResultKind {
  if (contentItem.isWallpaper) return SEARCH_RESULT_KIND.Wallpaper
  if (contentItem.isVideo) return SEARCH_RESULT_KIND.Video
  if (contentItem.isGame || contentItem.isHtml5Game) return SEARCH_RESULT_KIND.Game
  return SEARCH_RESULT_KIND.Other
}
