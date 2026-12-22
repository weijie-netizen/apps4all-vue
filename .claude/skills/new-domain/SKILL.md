---
name: new-domain
description: Add a new business domain (e.g. orders, invoices, customers) across the layers — types, API service, Pinia store, components, and optionally a view and route. Use when the user asks to add a new module, section, entity, resource, or API-backed page.
argument-hint: "[domain-name] [short description]"
---

Add a new domain. Request: $ARGUMENTS
(If that is empty, take the domain name and purpose from the user's message.)

1. Check `package.json`: if `axios` or `@vueuse/core` is missing, ask to install them before anything else.
2. Pick the domain name: a kebab-case noun for folders and files — plural for collections (`orders`, `order-returns`), singular for things there's only one of (`auth`, `cart`) — and singular for the type file (`types/order.ts`). If an existing domain overlaps, stop and ask whether to extend it.
3. Before writing code, post a plan and wait for approval:
   - types (DTO and UI model if they differ)
   - service functions and their endpoints
   - store state, getters, and actions (or "no store needed" if the state is local) — each create/update/delete action with its own pending flag (`isCreatingOrder`) for the button's loading state; state in `shallowRef` (lists updated by replacing the array) unless it's changed in place; if the store holds user data, a `$reset()` that goes into `useLogout()`
   - components, and any new view (which sets its own title with `usePageTitle`) + route
   - packages worth adding for this domain (e.g. `yup` for response validation, `dayjs` for dates), in the package-suggestion format from `.claude/rules/dependencies.md`, stable releases only — or "none needed"
4. After approval, install any approved packages with `pnpm add`, then create only what the plan needs:
   ```
   src/types/<domain-singular>.ts
   src/services/<domain>.api.ts
   src/stores/<domain>.store.ts
   src/components/<domain>/<Name>.vue
   src/views/<Name>View.vue            (only if it has its own screen)
   src/router/routes.ts                (named, lazy-loaded child route under the right layout, no title meta)
   src/composables/useLogout.ts        (add the store's $reset() if it holds user data)
   ```
   Read and follow `.claude/rules/typescript.md`, `api-services.md`, `state-pinia.md`, `vue-components.md`, and `routing.md` — read them before writing, because path-scoped rules only load once a matching file has been read.
5. Keep the layer rules from CLAUDE.md: components → store → service → `@/services/http` (axios). All imports use `@/`. Use VueUse inside stores and components where it fits (e.g. `useLocalStorage` for a persisted user preference; filters go in the URL query instead).
6. Use meaningful names throughout (see "Naming" in CLAUDE.md) — no `data`, `item`, `res`, or single-letter callback parameters.
7. Run `pnpm type-check` and `pnpm exec eslint` on the files you created. Fix failures in them.
8. Reply with the files you created, the packages added, and any API details you assumed that I need to confirm.
