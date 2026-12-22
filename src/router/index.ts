import { createRouter, createWebHistory } from 'vue-router'
import {
  cancelPageLoading,
  finishPageLoading,
  redirectIfSubscribed,
  requireSubscription,
  startPageLoading
} from './guards'
import { routes } from './routes'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    // Opening or closing the detail dialog only changes the query; keep the scroll position.
    if (to.path === from.path) return false
    return { top: 0 }
  }
})

// First, so the ring also covers the subscription check.
router.beforeEach(startPageLoading)
router.beforeEach(requireSubscription)
router.beforeEach(redirectIfSubscribed)
router.afterEach(finishPageLoading)
router.onError(cancelPageLoading)

export default router
