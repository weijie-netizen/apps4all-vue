import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
import { getCategoryContents } from '@/services/content.api'
import { toErrorMessage } from '@/services/http'
import { CATEGORY_SLUG } from '@/types/content'
import type { CategorySlug, ContentItem } from '@/types/content'

/** Enough for the largest category (Wallpapers: 279 items), as on the category pages. */
const CATEGORY_CONTENT_LIMIT = 500
const SEARCHABLE_CATEGORY_SLUGS: CategorySlug[] = Object.values(CATEGORY_SLUG)

/**
 * Everything search looks through: the Games, Videos and Wallpapers lists, loaded on the first
 * search and kept for the rest of the visit. The API's own search endpoint returns no results, so
 * search happens in the browser instead. A list that fails to load is tried again on the next
 * search, so its items don't stay missing until a page reload.
 */
export const useContentSearchStore = defineStore('content-search', () => {
  const itemsByCategory = shallowRef<Partial<Record<CategorySlug, ContentItem[]>>>({})
  const isLoadingSearchableItems = shallowRef(false)
  const errorMessage = shallowRef<string | null>(null)
  /** The load in progress, so searches typed while it runs wait for the same one. */
  let searchableItemsRequest: Promise<void> | null = null

  /** Every loaded item once, even if two categories list it. */
  const searchableItems = computed(() => {
    const loadedItems = Object.values(itemsByCategory.value).flat()
    return [...new Map(loadedItems.map((contentItem) => [contentItem.id, contentItem])).values()]
  })
  /** At least one list is in, so search can run (on what has loaded). */
  const hasLoadedSearchableItems = computed(() => Object.keys(itemsByCategory.value).length > 0)
  const missingCategorySlugs = computed(() =>
    SEARCHABLE_CATEGORY_SLUGS.filter((categorySlug) => !itemsByCategory.value[categorySlug])
  )

  /**
   * Loads the lists that aren't in yet. The first search waits for them; once some are in, later
   * searches run straight away on those while the missing ones are retried in the background, so
   * a list that keeps failing never slows search down.
   */
  function fetchSearchableItems(): Promise<void> {
    if (missingCategorySlugs.value.length === 0) return Promise.resolve()
    searchableItemsRequest ??= loadMissingCategories().finally(() => {
      searchableItemsRequest = null
    })
    return hasLoadedSearchableItems.value ? Promise.resolve() : searchableItemsRequest
  }

  async function loadMissingCategories(): Promise<void> {
    isLoadingSearchableItems.value = true
    errorMessage.value = null
    const categoryLists = await Promise.allSettled(
      missingCategorySlugs.value.map(async (categorySlug) => ({
        categorySlug,
        contentItems: await getCategoryContents(categorySlug, CATEGORY_CONTENT_LIMIT)
      }))
    )
    const loadedItemsByCategory: Partial<Record<CategorySlug, ContentItem[]>> = {}
    for (const categoryList of categoryLists) {
      if (categoryList.status === 'fulfilled') {
        loadedItemsByCategory[categoryList.value.categorySlug] = categoryList.value.contentItems
      }
    }
    itemsByCategory.value = { ...itemsByCategory.value, ...loadedItemsByCategory }

    // One list failing still leaves the others searchable; nothing loaded at all is an error.
    const failedList = categoryLists.find((categoryList) => categoryList.status === 'rejected')
    if (!hasLoadedSearchableItems.value && failedList) {
      errorMessage.value = toErrorMessage(failedList.reason)
    }
    isLoadingSearchableItems.value = false
  }

  function findSearchableItem(contentId: string): ContentItem | null {
    return searchableItems.value.find((contentItem) => contentItem.id === contentId) ?? null
  }

  function $reset(): void {
    itemsByCategory.value = {}
    isLoadingSearchableItems.value = false
    errorMessage.value = null
  }

  return {
    itemsByCategory,
    searchableItems,
    hasLoadedSearchableItems,
    isLoadingSearchableItems,
    errorMessage,
    fetchSearchableItems,
    findSearchableItem,
    $reset
  }
})
