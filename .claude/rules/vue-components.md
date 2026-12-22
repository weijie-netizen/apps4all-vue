---
paths:
  - "src/**/*.vue"
---

# Vue component rules

## File layout
- Block order: `<script setup lang="ts">` → `<template>` → `<style scoped>`.
- Order inside `<script setup>`:
  1. imports (external, then `@/`, then `./`; `import type` last)
  2. `defineProps` / `defineEmits` / `defineModel` / `defineSlots`
  3. lazy components: `const OrderDetailsDialog = defineAsyncComponent(() => import('./OrderDetailsDialog.vue'))` — after the macros, or `vue/define-macros-order` fails
  4. stores, router, and composables (`useOrdersStore()`, `useRoute()`)
  5. local state (`shallowRef` / `ref`)
  6. `computed`
  7. `watch` / `watchEffect`
  8. functions and event handlers
  9. lifecycle hooks (`onMounted`, …)
  10. `defineExpose` (only if a parent truly needs it)
- If `<script setup>` grows past ~150 lines or the template past ~120 lines, extract a child component or a composable.

## Props
- Type-based declaration with an interface named `Props`:
  ```ts
  interface Props {
    title: string
    size?: 'sm' | 'md' | 'lg'
  }
  const { title, size = 'md' } = defineProps<Props>()
  ```
- Destructured props stay reactive in the template and in `computed`, but pass a getter when handing them to `watch` or a composable: `watch(() => size, …)`, `useOrderDetails(() => orderId)`.
- Declare props in camelCase; write them in kebab-case in templates: `<OrderCard :order-id="orderId" />`.
- Prefer a few precise props over one large `options` object.

## Events and v-model
- Typed emits with named tuples — the tuple labels are part of the documentation, so name them properly:
  ```ts
  const emit = defineEmits<{
    orderSelected: [orderId: string]
    close: []
  }>()
  ```
- Declare events in camelCase; listen in kebab-case: `@order-selected="onOrderSelected"`.
- Two-way binding uses `defineModel`: `const isOpen = defineModel<boolean>('open', { default: false })`.

## Reactivity
- **Prefer `shallowRef` when nested reactivity isn't needed; otherwise use `ref`.** This applies in components, composables, and stores alike.
  | Use `shallowRef` for | Use `ref` for |
  |---|---|
  | Primitives: `isLoading`, `searchQuery`, `selectedOrderId` | Objects whose fields you change: a form bound with `v-model="orderForm.customerId"` |
  | Data you replace as a whole: `orders.value = await getOrders()` | Arrays you change in place: `push`, `splice`, `sort`, `lineItems.value[0].quantity = 2` |
  | Large API results you only display | Anything a child edits through a nested `v-model` |
- A `shallowRef` only reacts when `.value` itself is replaced. Changes inside it (`orders.value.push(order)`, `form.value.email = …`) update nothing and raise no error. Either replace the value (`orders.value = [...orders.value, createdOrder]`) or use `ref` — never patch it with `triggerRef`.
- Use `reactive` only for a grouped form object that is never reassigned, and never destructure it (use `toRefs`).
- Derived values are `computed`, never a `ref` kept in sync by a watcher. No side effects inside `computed`.
- `watch` is for side effects only (fetching, syncing to URL, analytics). Use `{ immediate: true }` rather than duplicating the call in `onMounted`.
- Template refs are named after the element's role: `const searchInput = useTemplateRef<HTMLInputElement>('searchInput')`.
- Use VueUse instead of hand-rolled browser logic — it cleans up automatically on unmount:
  | Instead of | Use |
  |---|---|
  | `window.addEventListener` / `removeEventListener` | `useEventListener` |
  | `localStorage` / `sessionStorage` | `useLocalStorage` / `useSessionStorage` |
  | `window.matchMedia`, resize-based breakpoints | `useMediaQuery` / `useBreakpoints` |
  | click-outside detection | `onClickOutside` |
  | `setTimeout` debounce / throttle | `useDebounceFn` / `useThrottleFn` / `watchDebounced` |
  | `setInterval` | `useIntervalFn` |
  | `IntersectionObserver` / `ResizeObserver` | `useIntersectionObserver` / `useResizeObserver` |
  | `navigator.clipboard` | `useClipboard` |

## Templates
- Use components as PascalCase, self-closing when empty: `<UserAvatar :user="currentUser" />`.
- No logic beyond a simple condition or property access in the template — move it into a well-named `computed` (`hasOverdueInvoices`, not `check`).
- `v-for` aliases are descriptive singular nouns: `v-for="invoice in overdueInvoices"`, not `v-for="i in list"`.
- Content that starts hidden uses `v-if`, so it isn't created until shown (see *Components that start hidden*). `v-show` is only for small, cheap markup that toggles constantly, such as a hover hint — never for a dialog or any other component with its own logic.
- Filter lists in a `computed` instead of combining `v-if` with `v-for`.
- Use slots (typed with `defineSlots`) for customisable content instead of boolean props that switch markup.

## Component responsibilities
- `components/base/Base*`: props in, events out, slots for content. Never import stores, services, or non-base components. Composables are fine when they use no stores or services themselves.
- `components/ui/` is reserved for components generated by a component library's CLI. Don't create hand-written components there.
- `components/<domain>/`: may use stores and composables; never import services — go through a store or composable.
- Views: receive route params as props, call store actions, set the page title with `usePageTitle`, lay out components. No HTTP, no heavy logic. Only views call `usePageTitle` — components and layouts never set the page title (ESLint blocks VueUse's `useTitle` outside `src/composables/usePageTitle.ts`).
- State shared inside one component family (`Tabs` + `TabPanel`) uses `createInjectionState` from `@vueuse/core`, which creates the typed injection key for you. Don't hand-roll `provide`/`inject` keys.

## Components that start hidden
A component the user can't see yet costs nothing until they ask for it. This covers dialogs, modals, drawers, dropdown menus, inactive tabs, collapsed panels, and heavy sections below the fold (charts, maps, editors).
1. **Don't download it:** declare it with `defineAsyncComponent(() => import('./OrderDetailsDialog.vue'))`, never a static `import`. Its code becomes a separate file that the browser fetches on first open.
2. **Don't render it:** show it with `v-if`, not `v-show`. `v-show` creates the component on page load and only hides it with CSS.
3. **Don't fetch its data early:** the hidden component loads its own data when it opens (in its setup or `onMounted`), not the parent when the page loads.

```vue
<script setup lang="ts">
import { defineAsyncComponent, shallowRef } from 'vue'
import BaseButton from '@/components/base/BaseButton.vue'

interface Props {
  orderId: string
}

const { orderId } = defineProps<Props>()

const OrderDetailsDialog = defineAsyncComponent(() => import('./OrderDetailsDialog.vue'))

const isOrderDetailsOpen = shallowRef(false)
</script>

<template>
  <BaseButton @click="isOrderDetailsOpen = true">View details</BaseButton>
  <OrderDetailsDialog v-if="isOrderDetailsOpen" :order-id="orderId" @close="isOrderDetailsOpen = false" />
</template>
```
- **Name them so the rule can be checked:** dialogs, modals, and drawers end in `Dialog`, `Modal`, or `Drawer`. ESLint then blocks a static import of one — generic shells such as `BaseDialog` are exempt, because the real dialogs that use them are already lazy — and any `v-show` on one, `BaseDialog` included.
- **Keeping state between openings** (a half-filled form) is the one exception: render on first open, then toggle the dialog's `open` model — `<OrderFormDialog v-if="hasOpenedOrderForm" v-model:open="isOrderFormOpen" />`, setting both flags when the button is pressed. That dialog declares `const isOpen = defineModel<boolean>('open', { default: true })` and passes it on with `<BaseDialog v-model:open="isOpen">`. Never `v-show`: hiding an open `<dialog>` with CSS leaves the page behind it inert.
- **Below-the-fold sections** render once they scroll into view: `useElementVisibility` from `@vueuse/core` on a placeholder, then `v-if` on the lazy component.
- **Tabs and accordions:** render only the active panel with `v-if`; lazy-load panels that are heavy.
- `<Transition>` works with `v-if`, so open/close animations are unaffected. Dialogs need no `<Teleport>`: `BaseDialog` opens a native `<dialog>` in the browser's top layer, above everything else.
- Opening a dialog is not an API call, so its trigger button doesn't need a loading state. If the dialog's chunk is large, give `defineAsyncComponent` a `loadingComponent` with `delay: 200`.

**`BaseDialog` contract** (create it this way if it doesn't exist): a native `<dialog>` that calls `showModal()` in `onMounted`, so the page behind it is inert, Escape closes it, and it renders above everything without `<Teleport>` or a z-index. Prop `title`, rendered as the heading and linked with `aria-labelledby`. `v-model:open` defaults to `true`; `false` calls `close()` and `true` calls `showModal()` again. It emits `close` whenever the native dialog closes, so the parent's `v-if` can remove it. A backdrop click closes it too: listen with `@click.self` on the `<dialog>`, give the `<dialog>` no padding, and pad an inner wrapper instead, so only clicks on the backdrop count. Slots: `default` and `footer`. Style `::backdrop` with tokens, and respect `prefers-reduced-motion` in any open/close animation.

## Actions that call an API
Any button (or link) that submits a form or triggers a request — save, create, delete, pay, send, log in — must:
1. **Show a loading state** while the request runs: a spinner, a progress label ("Saving…"), or both.
2. **Be disabled** until the request finishes, with `aria-busy="true"` while loading.
3. **Guard its handler**, because pressing Enter in a form submits without touching the button: `if (isCreatingOrder.value) return`.
4. **Re-enable on failure** — the pending flag is reset in the `finally` of the store action (or composable) that makes the request, never only on success.

Actions are `<button>`s; links are for navigation. If a design wants a link-styled action, style a `<button>` as a link instead of putting `@click` on an `<a>`.

```vue
<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import BaseButton from '@/components/base/BaseButton.vue'
import { useOrdersStore } from '@/stores/orders.store'
import type { CreateOrderPayload } from '@/types/order'

const router = useRouter()
const ordersStore = useOrdersStore()
const { isCreatingOrder, errorMessage } = storeToRefs(ordersStore)

// ref, not shallowRef: v-model writes to fields inside this object.
const orderForm = ref<CreateOrderPayload>({ customerId: '', productIds: [] })

async function onSubmit(): Promise<void> {
  if (isCreatingOrder.value) return
  const createdOrder = await ordersStore.createOrder(orderForm.value)
  if (createdOrder) void router.push({ name: 'order-detail', params: { id: createdOrder.id } })
}
</script>

<template>
  <form @submit.prevent="onSubmit">
    <label for="customer-id">Customer ID</label>
    <input id="customer-id" v-model="orderForm.customerId" required />
    <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
    <BaseButton type="submit" :is-loading="isCreatingOrder">Create order</BaseButton>
  </form>
</template>
```
- Forms with validation use `vee-validate` with a `yup` schema (`useForm` + `toTypedSchema` from `@vee-validate/yup`), if installed. The same rules apply: guard `handleSubmit`'s callback with the pending flag and bind it to the submit button.
- Use `BaseButton`'s `isLoading` prop rather than re-implementing the spinner. A plain `<button type="submit">` must bind `:disabled` and `:aria-busy`. ESLint requires both on a plain submit button, `:is-loading` on a `BaseButton` submit, and a `type` on every `<button>` — a `<button>` without one inside a form is a submit button.
- Per-row actions (delete in a table) track *which* item is pending — `deletingOrderId` — so only that row's button is disabled.
- Name the flag after the action (`isCreatingOrder`, `isDeletingOrder`, `isSendingInvite`) — not the shared `isLoading` used for loading the page, or the whole list would show a spinner.

**`BaseButton` contract** (create it this way if it doesn't exist): props `type` (`'button'` default, `'submit'`, `'reset'`), `variant`, `isLoading`, `isDisabled`; it renders `:disabled="isDisabled || isLoading"` and `:aria-busy="isLoading"`; shows a `currentColor` CSS spinner beside the label while loading (under `prefers-reduced-motion` the spinner stays visible but stops rotating); and emits `click`.

## Rendering HTML
HTML from users or the API is shown only through `components/base/BaseSafeHtml.vue` — the one file where ESLint allows `v-html`. Contract (create it this way if it doesn't exist): one `html` prop, sanitized in a `computed` with `DOMPurify.sanitize(html)`, rendered with `v-html` on a wrapper element. If `dompurify` isn't installed, suggest it first (see `.claude/rules/dependencies.md`). Never `v-html` or `innerHTML` anywhere else.

## Accessibility
- Clickable things are `<button>`, `<a href>`, or `<RouterLink>`, never a `<div @click>`.
- Every input has a `<label>` (or `aria-label`); every meaningful `<img>` has `alt`.
- Icon-only buttons need `aria-label`. Dialogs use `BaseDialog`: its native `<dialog>` keeps focus inside and closes on Escape. For a custom popover that isn't a dialog, suggest `@vueuse/integrations` + `focus-trap` rather than writing a focus trap.
