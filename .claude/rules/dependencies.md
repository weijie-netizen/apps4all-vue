<!-- No `paths` frontmatter on purpose: this file loads in every session, like CLAUDE.md.
     It holds the detailed dependency and API policy so CLAUDE.md stays under ~200 lines. -->

# Dependencies and APIs

## Required: axios and VueUse
`axios` and `@vueuse/core` are part of the stack. If either is missing from `package.json`, ask me before writing any code that needs it:
> axios / @vueuse/core aren't installed yet. Install them with `pnpm add axios @vueuse/core`?

## Prefer popular packages over hand-written code
Before implementing anything non-trivial, check in this order:
1. **Already installed?** Use it — check `package.json` first. VueUse covers event listeners, local/session storage, media queries and breakpoints, clipboard, click-outside, intersection/resize observers, debounce/throttle, intervals and timeouts, window/element size, scroll lock, dark mode, online status, and page title.
2. **Built into the platform?** Use it — `Intl` for number, currency, and date formatting; `structuredClone`; `crypto.randomUUID()`; `URLSearchParams`; `AbortController`; `<dialog>` for modal dialogs.
3. **Solved by a popular package?** Stop and ask me before writing it yourself. Popular means: widely used, a stable release (not experimental — see below), actively maintained (not deprecated or archived), ships TypeScript types, ESM and tree-shakeable, works with Vue 3, permissive license (MIT / Apache / BSD).
4. **Only if I decline or nothing fits**, write it by hand — and keep it small.

## Never install experimental packages
**Never install experimental packages.** Experimental means a prerelease version or tag (`@next`, `@beta`, `@alpha`, `@rc`, `@canary`, `2.0.0-beta.1`, …) or a package whose README or docs call it experimental, alpha, beta, preview, or work-in-progress. If the only fitting option is experimental, say so and offer a stable alternative or a hand-written version instead; if I really want it, I'll install it myself. A hook blocks prerelease installs, including ones run with `pnpm dlx` or `pnpm create`. `0.x` packages aren't banned (Vue's own `@vue/tsconfig` is `0.x`), but prefer a 1.0+ alternative and mention the version when you suggest one.

**The one deliberate exception is Oxfmt**, the preferred formatter. Its docs describe it as beta, so it counts as experimental under this rule — which is why you never install it yourself: use it when the project already has it, and use Prettier when it doesn't.

## How to suggest a package
Ask in this format, then wait for my answer before writing that part:
> **Package suggestion:** `dayjs` — relative dates and timezones for the order timeline.
> **Why:** widely used, stable (1.x), small, typed, MIT. Saves writing and maintaining custom date logic.
> **Alternatives:** `date-fns`.
> **Install:** `pnpm add dayjs` — OK?

Group packages that work together into one question. Common picks:

<!-- Maintainer note: vee-validate 5 (beta in 2026) drops @vee-validate/yup and toTypedSchema.
     When it's stable, update the form-validation row here and the form line in vue-components.md. -->

| Need | Suggest |
|---|---|
| Dates beyond `Intl` (parsing, relative time, timezones) | `dayjs` |
| Form validation | `vee-validate` + `yup` + `@vee-validate/yup` (not zod: vee-validate's zod adapter doesn't support zod 4) |
| Validating API responses | `yup` — the same schema library as forms, so the project has only one |
| Charts | `chart.js` + `vue-chartjs` |
| Translations | `vue-i18n` |
| Rich-text editor | `@tiptap/vue-3` |
| Rendering user or API HTML | `dompurify` — used only inside `BaseSafeHtml` |
| Focus trap in a custom popover (dialogs use native `<dialog>` instead) | `@vueuse/integrations` + `focus-trap` |
| Date picker | `@vuepic/vue-datepicker` |
| Filters, search, and pagination kept in the URL | `@vueuse/router` (`useRouteQuery`) |

## Use only public, documented APIs
Use every library — Vue, Vue Router, Pinia, VueUse, axios, and anything else installed — only through what its **official documentation** shows: the documented functions, components, options, and import paths. If you're unsure whether something is public, check the official docs (or the package's README and exported types) before using it. **Unless I explicitly ask**, never use:
- **Internal APIs:** `getCurrentInstance()` and anything reached through it (`instance.proxy`, `instance.appContext`), properties starting with `_` or `__` (`__v_isRef`, `_instance`), and anything tagged `@internal` or `@private` in a package's type definitions. Use the documented alternative: props, emits, `useAttrs()`, `useSlots()`, `useTemplateRef()`, `provide`/`inject`.
- **Internal packages and deep import paths:** `@vue/runtime-core`, `@vue/runtime-dom`, `@vue/reactivity`, `@vue/shared`, `@vue/compiler-*`, `vue/dist/*`, `vue/compiler-sfc`, `@vueuse/shared`, `@vueuse/core/*`, `axios/lib/*`, `axios/unsafe/*`, and `*/dist/*` in general. Import from the public entry: `vue`, `vue-router`, `pinia`, `@vueuse/core`, `axios`. Exception: a stylesheet the package's docs tell you to import (e.g. `@vuepic/vue-datepicker/dist/main.css`) is fine.
- **Experimental features:** anything the official docs mark experimental — e.g. Vue's `<Suspense>`, Vue Vapor mode, `vue-router/experimental`, options under `experimental` in `vite.config.ts` — and browser APIs that MDN marks experimental.
- **Deprecated APIs:** if the docs mark something deprecated, use its documented replacement.

If only an internal or experimental API can do what's needed, stop and tell me, together with the documented alternatives. ESLint blocks the internal packages, deep imports, `vue-router/experimental`, `getCurrentInstance`, and `<Suspense>`.
