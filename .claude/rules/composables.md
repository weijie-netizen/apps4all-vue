---
paths:
  - "src/composables/**"
---

# Composable rules

- **VueUse first.** Before writing a composable, check whether `@vueuse/core` already has it (browser APIs, sensors, storage, timing, element size/visibility). If it does, use it directly — don't wrap it without a reason. The `vueuse-functions` skill, if installed, lists every function.
- **Except:** never `useFetch`, `createFetch`, `useAxios`, or `createGlobalState`, and never a custom `useFetch`-style composable. Data comes from stores and services; shared state lives in Pinia (see Third-party skills in CLAUDE.md). `createSharedComposable` is only for sharing one browser listener or observer between components — never app data.
- State shared inside one component family (a `Tabs` + `TabPanel` pair) uses `createInjectionState`.
- Write your own composable only for app-specific logic (`useOrderFilters`, `useCheckoutSteps`), and build it on VueUse primitives where possible.
- If something needs a package that isn't installed (VueUse included), ask first using the format in `.claude/rules/dependencies.md`.
- Name it `use` + what it manages: `useOrderFilters`, `useUnsavedChangesGuard` — never `useHelpers` or `useUtils`.
- One composable per file; the file name matches the function (`useOrderFilters.ts`).
- Accept inputs as `MaybeRefOrGetter<T>` and read them with `toValue()`.
- Internal state uses `shallowRef` unless you change data inside it in place (then `ref`) — same rule as components.
- Return a plain object of refs and functions with an exported interface for the return type — never a `reactive()` object.
- Clean up everything you start (listeners, timers, observers). VueUse does this for you; hand-written code must use `onScopeDispose`.
- Composables may use stores and services, but never import components or views. A composable used by a base component (`components/base/`) uses neither, so base components stay generic.
- Logging out lives in `useLogout()`: it calls the auth store, then every other store's `$reset()` (see `.claude/rules/state-pinia.md` → Logout).
