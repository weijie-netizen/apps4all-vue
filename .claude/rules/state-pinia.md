---
paths:
  - "src/stores/**"
---

# Pinia store rules

## When to use a store
- State shared by components that aren't parent/child, or that must survive route changes → store.
- State used by one component or one parent/child pair → keep it local (`ref`, props, `defineModel`).
- Filters, search terms, sort order, pagination, and the active tab → the URL query, so a refresh or a shared link keeps them. Use `useRouteQuery` from `@vueuse/router` (ask to install if missing) or `router.replace({ query })` — never `useUrlSearchParams`.
- One store per domain in `src/stores/<domain>.store.ts` (`auth.store.ts`, `orders.store.ts`). No catch-all `app` or `main` store for unrelated state.

## Shape
- Setup-store syntax only — never the options object `defineStore('id', { state, actions })`, `createGlobalState`, or exported module-level `reactive()` singletons, whatever a skill or example suggests. The store id matches the file name:
  ```ts
  // src/stores/orders.store.ts
  import { defineStore } from 'pinia'
  import { computed, shallowRef } from 'vue'
  import { getOrders } from '@/services/orders.api'
  import { toErrorMessage } from '@/services/http'
  import type { Order } from '@/types/order'

  export const useOrdersStore = defineStore('orders', () => {
    const orders = shallowRef<Order[]>([])
    const isLoading = shallowRef(false)
    const errorMessage = shallowRef<string | null>(null)

    const paidOrders = computed(() => orders.value.filter((order) => order.status === 'paid'))

    async function fetchOrders(): Promise<void> {
      isLoading.value = true
      errorMessage.value = null
      try {
        orders.value = await getOrders()
      } catch (error) {
        errorMessage.value = toErrorMessage(error)
      } finally {
        isLoading.value = false
      }
    }

    function $reset(): void {
      orders.value = []
      isLoading.value = false
      errorMessage.value = null
    }

    return { orders, isLoading, errorMessage, paidOrders, fetchOrders, $reset }
  })
  ```
- State follows the component rule: `shallowRef` for primitives and for data you replace as a whole, `ref` for data you change in place. With a `shallowRef` list, add or remove items by replacing the array — `orders.value = [...orders.value, createdOrder]`, `orders.value = orders.value.filter((order) => order.id !== deletedOrderId)` — because `push` and `splice` don't trigger updates.
- Return every piece of state from the setup function (Pinia needs this for devtools and SSR).
- Setup stores have no built-in `$reset`; write one when the store holds user data, and add it to `useLogout()` (see Logout).
- Async actions own `isLoading` and `errorMessage`. Never let a rejected promise escape unhandled to the component. If the action passes an `AbortSignal`, return early when `isRequestCancelled(error)` (from `@/services/http`) instead of setting `errorMessage`.
- Actions that change data (create, update, delete, submit) get their own pending flag named after the action (`isCreatingOrder`, `isDeletingOrder`; for per-row actions, `deletingOrderId`), set before the request and reset in `finally`. They return the result — or `null` on failure — so the component can navigate or close a dialog. Components bind this flag to the button's loading/disabled state.
- State that must survive a page reload uses `useLocalStorage` from `@vueuse/core` inside the store — never raw `localStorage`:
  `const preferredCurrency = useLocalStorage<string>('preferred-currency', 'MYR')`
- Name state after its content (`orders`, `currentUser`), getters after what they return (`paidOrders`, `hasOrders`), actions with a verb (`fetchOrders`, `cancelOrder`).

## Usage
- Components change state by calling actions, not by assigning to store state directly.
- Destructure with `storeToRefs` for state and getters; take actions straight from the store:
  ```ts
  const ordersStore = useOrdersStore()
  const { orders, isLoading } = storeToRefs(ordersStore)
  const { fetchOrders } = ordersStore
  ```
- Stores call services; services never import stores. When an action and a service function share a name (`createOrder`), import the service as a namespace: `import * as ordersApi from '@/services/orders.api'` → `ordersApi.createOrder(payload)`.
- Stores never import components, views, or `@/composables` (VueUse composables from `@vueuse/core` are fine).
- No navigation (`router.push`) inside stores — return a result and let the component or guard navigate.
- No circular store dependencies. If two stores need each other, move the shared part into a third store.

## Logout
Logging out lives in one composable, `src/composables/useLogout.ts` — never inside a store. If the auth store reset the other stores itself, it would have to import all of them, and any store that reads the current user from the auth store would create a circular dependency.
- `logout()` calls `authStore.logout()` (the API call, with its own `isLoggingOut` flag, which `useLogout` also returns for the button), then resets every store that holds user data. The component navigates to `login` afterwards.
- `endExpiredSession()` calls `authStore.clearSession()` instead — no API call, because the session is already gone and the logout endpoint would just answer with another 401 — then resets the same stores. `main.ts` registers it once with `setUnauthorizedHandler` (see `.claude/rules/api-services.md`), followed by `router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } })`.
- Both share one internal `resetUserStores()`. When you add a store that holds user data, add its `$reset()` there.
