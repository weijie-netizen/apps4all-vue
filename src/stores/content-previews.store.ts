import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { ContentItem } from '@/types/content'

/**
 * The list cards the user opened, keyed by id. The detail dialog falls back to these when the
 * detail endpoint returns nothing for an id, so the dialog can still show what the card showed.
 */
export const useContentPreviewsStore = defineStore('content-previews', () => {
  const contentItemsById = shallowRef<Partial<Record<string, ContentItem>>>({})

  function rememberContentItem(contentItem: ContentItem): void {
    contentItemsById.value = { ...contentItemsById.value, [contentItem.id]: contentItem }
  }

  function findContentItem(contentId: string): ContentItem | null {
    return contentItemsById.value[contentId] ?? null
  }

  function $reset(): void {
    contentItemsById.value = {}
  }

  return { contentItemsById, rememberContentItem, findContentItem, $reset }
})
