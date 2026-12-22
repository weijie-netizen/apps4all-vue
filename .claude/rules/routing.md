---
paths:
  - "src/router/**"
  - "src/views/**"
  - "src/layouts/**"
---

# Routing, views, and layouts

## Routes (`src/router/routes.ts`)
- Every route you navigate to has a kebab-case `name`. Navigate by name, never by hand-built path strings:
  `router.push({ name: 'order-detail', params: { id: order.id } })`, `<RouterLink :to="{ name: 'orders' }">`.
- **Every route component is lazy-loaded** — views and layouts alike: `component: () => import('@/views/OrderDetailView.vue')`. Never a static `import OrderDetailView from '@/views/…'`, including for the home page or the 404 view. Only if I explicitly ask for a route to load eagerly, write the static import with `// eslint-disable-next-line no-restricted-imports -- loaded eagerly at the user's request` above it.
- Pass path params to views as props (`props: true`, or a function for type conversion). Views declare them with `defineProps` instead of reaching into `useRoute()`. Query state that the page changes (filters, search, pagination) uses `useRouteQuery` or `router.replace({ query })` — see `state-pinia.md`.
- Route `meta` is typed by augmenting `RouteMeta` in `src/types/router.d.ts` (`requiresAuth`). Don't add untyped meta keys. Never a `layout` key (layouts come from nesting) and never a `title` key (views set their own titles — see Page titles).
- The catch-all `/:pathMatch(.*)*` → `NotFoundView` is always the last route.

## Guards (`src/router/guards.ts`)
- Use return-value guards: return `true`, `false`, or a route location. Don't use the `next()` callback.
- Guards stay small and are named after what they check (`requireAuthentication`, `redirectIfLoggedIn`): check auth/permissions via the auth store, redirect with `{ name: 'login', query: { redirect: to.fullPath } }`.

## Page titles
- Every view sets its title with `usePageTitle` from `@/composables/usePageTitle`: `usePageTitle('Orders')`. For a title that depends on data or the language, pass a ref, computed, or getter: ``usePageTitle(() => `Order #${orderId}`)``, `usePageTitle(categoryTitle)`.
- `usePageTitle` wraps VueUse's `useTitle` and adds the app name from the one template in `src/utils/page-title.ts` (`PAGE_TITLE_TEMPLATE`), so views never pass `titleTemplate` themselves.
- Only views call `usePageTitle`. Components and layouts never set the title, routes carry no title, and nothing writes `document.title` — ESLint blocks `useTitle` everywhere except `src/composables/usePageTitle.ts`, and `document.title` everywhere.

## Views
- One view per route, named `<Something>View.vue`, in `src/views/` (group by folder when there are many: `views/orders/`).
- Views are thin: receive props, trigger store actions or composables, set the page title, arrange components, and handle loading / empty / error states.
- No service imports, no business rules, no large blocks of markup — push those into `components/<domain>/`.

## Layouts
- **Always use nested routes for layouts** — unless I ask for something else. A layout is a parent route whose `component` is the lazy-loaded layout, and the pages are its `children`:
  ```ts
  export const routes: RouteRecordRaw[] = [
    {
      path: '/',
      component: () => import('@/layouts/DefaultLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        { path: '', name: 'home', component: () => import('@/views/HomeView.vue') },
        { path: 'orders', name: 'orders', component: () => import('@/views/OrdersView.vue') },
        {
          path: 'orders/:id',
          name: 'order-detail',
          component: () => import('@/views/OrderDetailView.vue'),
          props: true,
        },
      ],
    },
    {
      path: '/login',
      component: () => import('@/layouts/AuthLayout.vue'),
      children: [{ path: '', name: 'login', component: () => import('@/views/LoginView.vue') }],
    },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue') },
  ]
  ```
- **Name the children, not the layout parent.** A named parent with an empty-path child makes Vue Router warn, and navigating to the parent's name won't render that child. Put the name on the `path: ''` child instead.
- **Put shared `meta` on the layout parent.** Children inherit it, so `requiresAuth: true` on the layout protects every page inside it; a child adds or overrides its own keys (`requiresAuth: false` for a public page).
- Layout components live in `src/layouts/`, render the app shell (`AppHeader`, `AppSidebar`) plus `<RouterView />` for the child page, and are named `<Something>Layout.vue`.
- `App.vue` renders only `<RouterView />` (plus app-wide things like a toast container). Never pick a layout there with `meta.layout`, `<component :is>`, or `v-if` on route names.
- Layouts and views get route information from `useRoute()` and navigate with `useRouter()` from `vue-router`. Never import the router instance (`@/router`) outside `main.ts`.
