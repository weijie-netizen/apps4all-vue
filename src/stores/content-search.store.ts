import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import { getCategoryContents } from '@/services/content.api'
import { toErrorMessage } from '@/services/http'
import { CATEGORY_SLUG } from '@/types/content'
import type { ContentItem } from '@/types/content'

/** Enough for the largest category (Wallpapers: 279 items), as on the category pages. */
const CATEGORY_CONTENT_LIMIT = 500

/**
 * Everything search looks through: the Games, Videos and Wallpapers lists, loaded on the first search and
 * kept for the rest of the visit. The API's own search endpoint returns no results, so search
 * happens in the browser instead.
 */
export const useContentSearchStore = defineStore('content-search', () => {
  const searchableItems = shallowRef<ContentItem[]>([])
  const hasLoadedSearchableItems = shallowRef(false)
  const isLoadingSearchableItems = shallowRef(false)
  const errorMessage = shallowRef<string | null>(null)
  /** The load in progress, so searches typed while it runs wait for the same one. */
  let searchableItemsRequest: Promise<void> | null = null

  /** Loads the lists once; later calls reuse them. A failed load is tried again next time. */
  function fetchSearchableItems(): Promise<void> {
    if (hasLoadedSearchableItems.value) return Promise.resolve()
    searchableItemsRequest ??= loadSearchableItems().finally(() => {
      searchableItemsRequest = null
    })
    return searchableItemsRequest
  }

  async function loadSearchableItems(): Promise<void> {
    isLoadingSearchableItems.value = true
    errorMessage.value = null
    try {
      const categoryLists = await Promise.allSettled(
        Object.values(CATEGORY_SLUG).map((categorySlug) =>
          getCategoryContents(categorySlug, CATEGORY_CONTENT_LIMIT)
        )
      )
      const loadedLists = categoryLists.flatMap((categoryList) =>
        categoryList.status === 'fulfilled' ? [categoryList.value] : []
      )
      const failedList = categoryLists.find((categoryList) => categoryList.status === 'rejected')
      // One category failing still leaves the others searchable; nothing loaded counts as an error.
      if (loadedLists.length === 0 && failedList) {
        errorMessage.value = toErrorMessage(failedList.reason)
        return
      }
      const itemsById = new Map(
        loadedLists.flat().map((contentItem) => [contentItem.id, contentItem])
      )
      searchableItems.value = [...itemsById.values()]
      hasLoadedSearchableItems.value = true
    } catch (error) {
      errorMessage.value = toErrorMessage(error)
    } finally {
      isLoadingSearchableItems.value = false
    }
  }

  function findSearchableItem(contentId: string): ContentItem | null {
    return searchableItems.value.find((contentItem) => contentItem.id === contentId) ?? null
  }

  function $reset(): void {
    searchableItems.value = []
    hasLoadedSearchableItems.value = false
    isLoadingSearchableItems.value = false
    errorMessage.value = null
  }

  return {
    searchableItems,
    hasLoadedSearchableItems,
    isLoadingSearchableItems,
    errorMessage,
    fetchSearchableItems,
    findSearchableItem,
    $reset
  }
})
