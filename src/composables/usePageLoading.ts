import { onScopeDispose, toValue, watch } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import { usePageLoadingStore } from '@/stores/page-loading.store'

/**
 * Tells the layout that this view is still fetching its content, so the content area shows the
 * loading ring until `isLoading` turns false. Leaving the view ends its report.
 */
export function usePageLoading(isLoading: MaybeRefOrGetter<boolean>): void {
  const pageLoadingStore = usePageLoadingStore()
  let isReportingLoading = false

  function reportLoading(isNowLoading: boolean): void {
    if (isNowLoading === isReportingLoading) return
    isReportingLoading = isNowLoading
    if (isNowLoading) pageLoadingStore.startContentLoading()
    else pageLoadingStore.finishContentLoading()
  }

  watch(() => toValue(isLoading), reportLoading, { immediate: true })

  onScopeDispose(() => reportLoading(false))
}
