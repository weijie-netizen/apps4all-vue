---
name: vue-review
description: Review changed or specified Vue/TypeScript files against this project's rules and report violations with fixes. Use when the user asks to review, audit, check, or clean up code, or before a PR.
argument-hint: "[path or blank for uncommitted changes]"
allowed-tools:
  - Read
  - Grep
  - Glob
  - "Bash(git diff:*)"
  - "Bash(git status:*)"
---

Review target: $ARGUMENTS
(If empty, review uncommitted changes: run `git status` and read every new, untracked file it lists in full, then `git diff HEAD` for edits to tracked files, staged or not. Before a PR, review the whole branch with `git diff main...HEAD`, using the repo's main branch name.)

Read CLAUDE.md and every file in `.claude/rules/`, then check the target files for:

- Structure: file in the right folder for its layer, correct file name and suffix
- Imports: `@/` alias only (no `../`), `import type` for types, and each layer imports only what the table in CLAUDE.md allows — including base components that import non-base components, or a composable that uses a store or service
- Naming: every variable, function, class, type, prop, event, ref, and `v-for` alias says what it is or does; booleans use `is/has/can/should`; functions start with a verb; no vague names (`data`, `item`, `res`, `temp`) or single letters
- Components: `<script setup lang="ts">`, block and section order, typed props/emits, no prop mutation, stable `v-for` keys, no `v-if` + `v-for` on one element, template logic moved to `computed`, size limits
- Reactivity: `shallowRef` where nested reactivity isn't needed; `ref` wherever data is changed in place — flag any `shallowRef` that is mutated inside (`push`, `splice`, nested field writes, nested `v-model`), because those updates are silently lost
- Loading: views and layouts lazy-loaded (no static imports of `@/views` or `@/layouts` unless the user asked); anything that starts hidden — dialogs, drawers, menus, inactive tabs, collapsed panels, below-the-fold sections — uses `defineAsyncComponent` plus `v-if` and fetches its data when it opens; dialogs are built on `BaseDialog` and never use `v-show` (state kept between openings uses `v-if` + `v-model:open`)
- Routing: layouts are parent routes with pages as `children` (no `meta.layout` switching in `App.vue`); names on the children, not the layout parent; shared `meta` such as `requiresAuth` on the parent; no `title` meta
- Page titles: every view calls `usePageTitle`; nothing else sets the title (no `usePageTitle` outside views, no `useTitle` outside `src/composables/usePageTitle.ts`, no `document.title`)
- TypeScript: no `any`, no `!`, no `enum`, explicit return types on exports; data we don't control (third-party APIs, stored objects, query params) validated before use
- Data flow: axios imported only in `src/services/http.ts`, no `fetch`, components never import services, services free of Vue/VueUse and stores, stores own loading/error state, cancelled requests skipped with `isRequestCancelled` instead of shown as errors
- Logout: logging out and store resets only in `useLogout()`; every store that holds user data has a `$reset()` there; no store imports other stores to reset them
- HTML: `v-html` only inside `BaseSafeHtml`; no `innerHTML`
- Dependencies: hand-written code that VueUse or an already-installed package covers (listeners, storage, debounce, observers, clipboard); non-trivial hand-written code a popular package would replace — suggest a stable package with its `pnpm add` command (don't install); flag any experimental (prerelease) versions in `package.json`
- Styling: scoped CSS with tokens by default (or the project's existing approach), no CSS framework or preprocessor added unasked, no `!important`
- APIs: only public APIs from each library's official docs — flag internal ones (`getCurrentInstance`, `_`-prefixed properties, `@vue/*` internals, `*/dist/*` deep imports), experimental ones (`<Suspense>`, `vue-router/experimental`), and deprecated ones, with the documented alternative
- Lint: `eslint-disable` comments the user didn't ask for, or without a reason after `--`
- Clickable elements: `<button>` / `<a href>` / `<RouterLink>` only (pointer cursor via `base.css`), no `@click` on a `<div>` or `<span>`, no `cursor: default` overrides
- API-calling buttons: loading state shown, disabled while pending, handler guarded against a second submit, pending flag reset in `finally`, per-row actions track which item is pending
- Accessibility: labels, alt text, `aria-busy` on loading buttons, a `type` on every `<button>`

Report as a table: file:line | rule broken | suggested fix (include the better name for naming issues). Group by severity (must fix / should fix / nit). Do not edit files unless the user asks you to apply the fixes.
