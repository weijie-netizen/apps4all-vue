import { nextTick } from 'vue'
import { START_LOCATION } from 'vue-router'
import type { RouteLocationNormalized, RouteLocationRaw } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { usePageLoadingStore } from '@/stores/page-loading.store'

/**
 * Switching to another page stays in the app: the header and menu stay, and only the content area
 * changes. The content area shows the loading ring from here until the new page has loaded (its
 * code here, its content through `usePageLoading`). Changes to the query only (opening the detail
 * dialog, picking a subcategory or wallpaper type) show no ring.
 */
export function startPageLoading(to: RouteLocationNormalized, from: RouteLocationNormalized): true {
  if (from !== START_LOCATION && to.path !== from.path) {
    usePageLoadingStore().startPageSwitch(to.fullPath)
  }
  return true
}

/**
 * Runs after every navigation. Waits for the new page to render first, so its own loading report
 * takes over without the ring flickering off and on in between.
 */
export function finishPageLoading(to: RouteLocationNormalized): void {
  void nextTick(() => usePageLoadingStore().finishPageSwitch(to.fullPath))
}

/** A navigation that failed with an error (e.g. a page's code didn't download) ends the ring. */
export function cancelPageLoading(): void {
  usePageLoadingStore().finishPageSwitch()
}

/** Pages marked `requiresAuth` need an active subscription; everyone else goes to the MSISDN login. */
export async function requireSubscription(
  to: RouteLocationNormalized
): Promise<true | RouteLocationRaw> {
  const authStore = useAuthStore()
  if (to.meta.requiresAuth === false) {
    // Public pages inside the portal open for everyone, but a subscriber who lands here directly still gets their menu.
    void authStore.ensureSession()
    return true
  }
  if (!to.meta.requiresAuth) return true
  const isSubscribed = await authStore.ensureSession()
  if (isSubscribed) return true
  return { name: 'login', query: { redirect: to.fullPath } }
}

/** Subscribers who open the login page go straight to the portal. */
export async function redirectIfSubscribed(
  to: RouteLocationNormalized
): Promise<true | RouteLocationRaw> {
  if (to.name !== 'login') return true
  const isSubscribed = await useAuthStore().ensureSession()
  return isSubscribed ? { name: 'home' } : true
}
