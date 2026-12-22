import type { RouteRecordRaw } from 'vue-router'
import { CONTENT_DETAIL_QUERY_KEY } from '@/utils/content-detail-query'
import { toSafeRedirectPath } from '@/utils/redirect-path'
import { isWallpaperFormat } from '@/utils/wallpaper-format'
export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('@/layouts/DefaultLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', name: 'home', component: () => import('@/views/HomeView.vue') },
      {
        path: 'category/:categorySlug',
        name: 'category',
        component: () => import('@/views/CategoryView.vue'),
        props: (route) => ({
          categorySlug: String(route.params.categorySlug),
          subcategorySlug:
            typeof route.query.sub === 'string' && route.query.sub !== '' ? route.query.sub : null,
          // Wallpapers page only: `?format=mobile` or `?format=desktop` shows just that type.
          wallpaperFormat: isWallpaperFormat(route.query.format) ? route.query.format : null
        })
      },
      {
        // Old Games page address; the Games category page now lists the HTML5 games.
        path: 'games',
        name: 'html5-games',
        redirect: { name: 'category', params: { categorySlug: 'Game' } }
      },
      {
        // A game opened from its preview dialog's Play button.
        path: 'play/:contentId',
        name: 'game-play',
        component: () => import('@/views/GamePlayView.vue'),
        props: true
      },
      { path: 'popular', name: 'popular', component: () => import('@/views/PopularView.vue') },
      {
        path: 'privacy',
        name: 'privacy',
        component: () => import('@/views/PrivacyView.vue'),
        meta: { requiresAuth: false }
      },
      {
        // Old share links: /detail/123 → home with the app's detail dialog open.
        path: 'detail/:contentId',
        name: 'legacy-content-detail',
        redirect: (to) => ({
          name: 'home',
          query: { [CONTENT_DETAIL_QUERY_KEY]: String(to.params.contentId) }
        })
      }
    ]
  },
  {
    path: '/subscribe',
    component: () => import('@/layouts/AuthLayout.vue'),
    children: [
      {
        path: '',
        name: 'login',
        component: () => import('@/views/LoginView.vue'),
        props: (route) => ({ redirectPath: toSafeRedirectPath(route.query.redirect) })
      }
    ]
  },
  {
    // Marketing links carry the subscriber's auth code as the only path segment: /264p2 or /264_2.
    path: '/:authCode',
    name: 'auth-code',
    component: () => import('@/views/AuthCodeView.vue'),
    props: true
  },
  {
    // Unknown addresses show "Page not found" inside the normal layout (header and menu), open to
    // everyone.
    path: '/:pathMatch(.*)*',
    component: () => import('@/layouts/DefaultLayout.vue'),
    meta: { requiresAuth: false },
    children: [{ path: '', name: 'not-found', component: () => import('@/views/NotFoundView.vue') }]
  }
]
