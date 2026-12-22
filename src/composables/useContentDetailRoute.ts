import { computed } from 'vue'
import type { ComputedRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { RouteLocationRaw } from 'vue-router'
import { CONTENT_DETAIL_QUERY_KEY } from '@/utils/content-detail-query'

export interface ContentDetailRoute {
  /** Id of the app whose detail dialog is open, or `null`. */
  openContentId: ComputedRef<string | null>
  /** Location of the current page with the detail dialog of `contentId` open. */
  contentDetailLocation: (contentId: string) => RouteLocationRaw
  closeContentDetail: () => Promise<void>
}

export function useContentDetailRoute(): ContentDetailRoute {
  const route = useRoute()
  const router = useRouter()

  const openContentId = computed(() => {
    const contentIdQuery = route.query[CONTENT_DETAIL_QUERY_KEY]
    return typeof contentIdQuery === 'string' && contentIdQuery !== '' ? contentIdQuery : null
  })

  function contentDetailLocation(contentId: string): RouteLocationRaw {
    return { query: { ...route.query, [CONTENT_DETAIL_QUERY_KEY]: contentId } }
  }

  async function closeContentDetail(): Promise<void> {
    const remainingQuery = Object.fromEntries(
      Object.entries(route.query).filter(([queryKey]) => queryKey !== CONTENT_DETAIL_QUERY_KEY)
    )
    await router.replace({ query: remainingQuery })
  }

  return { openContentId, contentDetailLocation, closeContentDetail }
}
