import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'

/**
 * Whether the page inside the layout is loading: the router is switching to another page, or the
 * page on screen is still fetching its content. The layout covers its content with a loading ring
 * while it is.
 */
export const usePageLoadingStore = defineStore('page-loading', () => {
  /** Full path of the page the router is switching to, or null when no switch is under way. */
  const switchingToPath = shallowRef<string | null>(null)
  /** How many parts of the page on screen are still fetching their content. */
  const loadingContentCount = shallowRef(0)

  const isPageLoading = computed(
    () => switchingToPath.value !== null || loadingContentCount.value > 0
  )

  function startPageSwitch(targetPath: string): void {
    switchingToPath.value = targetPath
  }

  /**
   * Ends the switch to `targetPath`. A switch that was redirected or replaced by a newer one is
   * ignored, so the ring stays until the page actually shown has switched. Without a path, ends
   * whatever switch is under way (for navigation errors).
   */
  function finishPageSwitch(targetPath?: string): void {
    if (targetPath !== undefined && targetPath !== switchingToPath.value) return
    switchingToPath.value = null
  }

  function startContentLoading(): void {
    loadingContentCount.value += 1
  }

  function finishContentLoading(): void {
    loadingContentCount.value = Math.max(0, loadingContentCount.value - 1)
  }

  return {
    switchingToPath,
    loadingContentCount,
    isPageLoading,
    startPageSwitch,
    finishPageSwitch,
    startContentLoading,
    finishContentLoading
  }
})
