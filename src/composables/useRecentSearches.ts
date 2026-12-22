import { useLocalStorage } from '@vueuse/core'
import { computed } from 'vue'
import type { ComputedRef } from 'vue'

const RECENT_SEARCHES_STORAGE_KEY = 'recentSearches_a4all'
const MAX_RECENT_SEARCHES = 5

export interface RecentSearches {
  recentSearches: ComputedRef<string[]>
  addRecentSearch: (searchTerm: string) => void
  clearRecentSearches: () => void
}

/** The last few search terms, kept in this browser only. */
export function useRecentSearches(): RecentSearches {
  const storedSearches = useLocalStorage<string[]>(RECENT_SEARCHES_STORAGE_KEY, [])

  // Storage can be edited by hand, so keep only the strings.
  const recentSearches = computed(() =>
    Array.isArray(storedSearches.value)
      ? storedSearches.value.filter(
          (searchTerm): searchTerm is string => typeof searchTerm === 'string'
        )
      : []
  )

  function addRecentSearch(searchTerm: string): void {
    const trimmedTerm = searchTerm.trim()
    if (trimmedTerm === '') return
    storedSearches.value = [
      trimmedTerm,
      ...recentSearches.value.filter(
        (recentSearch) => recentSearch.toLowerCase() !== trimmedTerm.toLowerCase()
      )
    ].slice(0, MAX_RECENT_SEARCHES)
  }

  function clearRecentSearches(): void {
    storedSearches.value = []
  }

  return { recentSearches, addRecentSearch, clearRecentSearches }
}
