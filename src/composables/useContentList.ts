import { shallowRef } from 'vue'
import type { Ref } from 'vue'
import { getPopularContents } from '@/services/content.api'
import { toErrorMessage } from '@/services/http'
import type { ContentItem } from '@/types/content'

const POPULAR_LIMIT = 50

export type ContentListKind = 'popular'

export interface ContentListState {
  contentItems: Ref<ContentItem[]>
  isLoading: Ref<boolean>
  errorMessage: Ref<string | null>
  reloadContentItems: () => Promise<void>
}

const CONTENT_LIST_LOADERS: Record<ContentListKind, () => Promise<ContentItem[]>> = {
  popular: () => getPopularContents(POPULAR_LIMIT)
}

/** One of the portal's fixed full-page lists (Popular). */
export function useContentList(contentListKind: ContentListKind): ContentListState {
  const contentItems = shallowRef<ContentItem[]>([])
  const isLoading = shallowRef(false)
  const errorMessage = shallowRef<string | null>(null)

  async function reloadContentItems(): Promise<void> {
    isLoading.value = true
    errorMessage.value = null
    try {
      contentItems.value = await CONTENT_LIST_LOADERS[contentListKind]()
    } catch (error) {
      errorMessage.value = toErrorMessage(error)
    } finally {
      isLoading.value = false
    }
  }

  void reloadContentItems()

  return { contentItems, isLoading, errorMessage, reloadContentItems }
}
