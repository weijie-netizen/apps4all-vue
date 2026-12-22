# Vue 3 + Claude Code rules kit

Makes Claude Code follow the same Vue 3 structure and conventions on every prompt — with Node.js 24, pnpm, axios, and VueUse, and a habit of suggesting popular packages instead of hand-writing everything.

## What's inside

```
CLAUDE.md                        ← loaded at the start of EVERY session (stack, dependencies policy, structure, naming, rules, workflow)
eslint.project-rules.ts          ← ESLint rules that enforce layers, imports, naming, axios-only-in-http.ts, and VueUse-first
.claude/
├── settings.json                ← registers the hooks below; denies npm / npx / yarn and reading local .env files
├── hooks/
│   ├── check-environment.mjs    ← session start: tells Claude if Node isn't v24, isn't pinned yet, axios / VueUse are missing, prerelease versions are installed, or a script uses an experimental flag — Claude then asks you once before changing anything
│   ├── package-manager-guard.mjs← blocks npm / npx / yarn and experimental packages (also in pnpm dlx / create); asks you to confirm every pnpm add / remove / update
│   ├── protect-files.mjs        ← blocks edits to every .env* file except .env.example (e.g. .env.development, .env.production), lockfiles, dist/, node_modules/, .git/; asks before edits to .claude/ and the ESLint config
│   └── format-and-lint.mjs      ← after every edit: Oxfmt (or Prettier) + oxlint + ESLint --fix; leftover errors — or an ESLint that can't run — go back to Claude
├── rules/                       ← detailed rules; most load when Claude opens matching files
│   ├── dependencies.md          (always loaded: package policy, common picks, public-APIs-only rule)
│   ├── vue-components.md        (src/**/*.vue)
│   ├── typescript.md            (src/**/*.ts, *.vue)
│   ├── composables.md           (src/composables/)
│   ├── state-pinia.md           (src/stores/)
│   ├── api-services.md          (src/services/, env.d.ts)
│   ├── routing.md               (router/, views/, layouts/)
│   └── styling.md               (*.vue, assets/**/*.css)
└── skills/                      ← slash commands Claude can also pick automatically
    ├── new-component/           /new-component OrderSummaryCard orders
    ├── new-domain/              /new-domain invoices "list + detail from /api/invoices"
    └── vue-review/              /vue-review  (reviews uncommitted changes against the rules)
```

## Setup

1. **Install Node.js 24 and pnpm** (skip what you already have):
   ```bash
   nvm install 24 && nvm use 24      # or: fnm install 24 && fnm use 24
   npm install -g pnpm               # the only time you'll use npm
   ```

2. **Create the project** (skip if you already have one):
   ```bash
   pnpm create vue@latest my-app
   ```
   Pick TypeScript, Router, Pinia, ESLint, and **Oxfmt** as the formatter. Prettier works too — the kit uses Oxfmt when it's installed and falls back to Prettier otherwise. Oxfmt's own docs describe it as beta, which is why the kit never installs it for you; choosing it here is your decision. Don't choose the Vue 3.6 Release Candidate option — the kit never uses prerelease versions. Then `cd my-app && pnpm install`.

3. **Copy the kit** into the project root: `CLAUDE.md`, `.claude/`, and `eslint.project-rules.ts`.
   (`.claude` starts with a dot — on macOS press `Cmd+Shift+.` in Finder to see it.)

4. **Wire up the ESLint rules** in `eslint.config.ts` — two lines:
   ```ts
   import skipFormatting from 'eslint-config-prettier/flat'
   import projectRules from './eslint.project-rules'        // ← add

   export default defineConfigWithVueTs(
     // ...existing entries...
     vueTsConfigs.recommended,
     // ...pluginOxlint, skipFormatting...
     ...projectRules,                                         // ← add, as the very last entry
   )
   ```
   Keep it last. `eslint-plugin-oxlint` turns off every ESLint rule that oxlint also runs, so if it came after your rules, enabling more oxlint categories in `.oxlintrc.json` would silently switch off the layer and import rules.

5. **Open Claude Code** in the project (`claude`) and check:
   - `/context` → `CLAUDE.md` appears under *Memory files*
   - `/hooks` → one `SessionStart`, two `PreToolUse`, and one `PostToolUse` hook
   - `/` → `new-component`, `new-domain`, `vue-review` are listed

6. **Send the first-time setup prompt:**
   > *Set up this project according to CLAUDE.md: install axios and VueUse if they're missing, pin Node 24 (`.nvmrc`, `engines.node`, `packageManager`, `engineStrict` in `pnpm-workspace.yaml`), remove any experimental flag from the `format` script (create-vue adds `--experimental-cli` when you choose Prettier), create `src/services/http.ts`, `src/assets/styles/tokens.css`, and `src/assets/styles/base.css`, and remove the create-vue demo files (HelloWorld, TheWelcome, WelcomeItem, icons, counter store, and the demo styles `src/assets/base.css`, `src/assets/main.css`, `src/assets/logo.svg`).*

   You'll get a confirmation prompt before `pnpm add` runs. If you skip this step, nothing breaks: at the start of a session Claude asks you once whether to add the missing pieces, and it creates `http.ts`, `tokens.css`, and `base.css` the first time it needs them.

7. **Optional — add the VueUse skill:**
   ```bash
   pnpm dlx skills add vueuse/skills --skill vueuse-functions -a claude-code -y
   ```
   `vueuse-functions` is maintained by the VueUse team. It lists every VueUse function (~270) with when-to-use rules and a reference page each, so Claude picks the right composable instead of hand-writing one.

   Commit `.claude/skills/`, `.agents/skills/` (the installer may keep the files there and link to them), and `skills-lock.json`. Update later with `pnpm dlx skills update -p -y`. See *Third-party skills* below for what `CLAUDE.md` overrides.

   Installed the other Vue skills from an earlier version of this guide? Remove them:
   ```bash
   pnpm dlx skills remove vue-best-practices vue-router-best-practices vue-pinia-best-practices create-adaptable-composable vue-debug-guides -a claude-code -y
   ```

8. **Try the package habit:** ask for something like *"add a relative 'ordered 3 days ago' label to OrderSummaryCard"*. Claude should suggest a package (e.g. `dayjs`) with its install command and wait, rather than writing date maths by hand. If you approve, you'll get a confirmation prompt before `pnpm add` runs.

## How the layers work together

| Layer | When it applies | Strength |
|---|---|---|
| `CLAUDE.md` | Every session, every prompt | Guidance — Claude reads it, but it isn't a hard guarantee |
| `.claude/rules/*.md` | Most when Claude reads a matching file; `dependencies.md` every session | Guidance, loaded only when relevant so it doesn't crowd out context |
| Skills | When you type `/name` or Claude sees a matching request | A step-by-step checklist for recurring tasks |
| Hooks, permission rules, and ESLint rules | Every session start, command, and file edit | **Enforced** — blocked commands, confirmation prompts for package changes and guardrail edits, blocked files, and lint errors Claude must fix |

What the ESLint rules check automatically:
- **Layers:** the import table in `CLAUDE.md` (e.g. components, layouts, and `App.vue` can't import services; base components import only other base components; the router imports only views, layouts, and stores; services and utils can't import Vue, VueUse, or stores)
- **Imports:** `@/` alias only, no `../`; axios only in `src/services/http.ts`; no other HTTP libraries; no `fetch`, `window.fetch`, or `globalThis.fetch`
- **VueUse-first:** raw `window`/`document` `addEventListener`, `localStorage`/`sessionStorage`, `matchMedia`, `setInterval`, `IntersectionObserver`/`ResizeObserver`/`MutationObserver`, and `navigator.clipboard` are errors whose message names the VueUse composable to use instead
- **Naming:** no single-letter names (except `i`, `j`, `x`, `y`, `T`, `_`); no vague names (`data`, `info`, `item`, `obj`, `val`, `res`, `err`, `temp`, `tmp`, `cb`, `foo`, `bar`, `stuff`, `thing`); PascalCase classes/types, camelCase functions and parameters; no `I` prefix on interfaces. `src/services/http.ts` is exempt from the vague-name list, since it reads axios's `data` field
- **Vue:** `<script setup lang="ts">`, block order, typed props/emits, macro order, casing, `useTemplateRef`, no `v-html` outside `BaseSafeHtml`
- **Page titles:** `useTitle` can only be imported in `src/views/`, and `document.title` is blocked everywhere
- **Lazy loading:** static imports of views and layouts (`@/views/…`, `@/layouts/…`) are errors, so route components — views and layouts — are always `() => import(…)`; an eager import the user asked for carries an `eslint-disable-next-line` comment saying so
- **Hidden components:** a static import of a component ending in `Dialog`, `Modal`, or `Drawer` is an error (use `defineAsyncComponent`; `Base*` shells such as `BaseDialog` are exempt), and so is any `v-show` on one — dialogs are native `<dialog>` elements, and hiding an open one with CSS would leave the page inert
- **Clickable elements:** no `@click` on `<div>`, `<span>`, and similar, with no exceptions (use `<button>`, `<a href>`, or `<RouterLink>`, which get the pointer cursor from `base.css`); no `<a>` without `href`; every `<button>` has a `type`; every `type="submit"` button must bind `:disabled` and `:aria-busy` (or `:is-loading` on `BaseButton`) so it shows loading and can't be double-clicked
- **TypeScript:** no `any`, no `!`, no `enum`, `import type`
- **Public APIs only:** internal packages and deep imports (`@vue/runtime-core`, `@vue/reactivity`, `@vue/shared`, `@vueuse/shared`, `axios/unsafe/*`, `*/dist/*`, …), `vue-router/experimental`, `getCurrentInstance`, and `<Suspense>` (experimental per the Vue docs) are errors
- **Third-party skill conflicts:** `useFetch`, `createFetch`, `useAxios`, `createGlobalState`, and `useUrlSearchParams` imports are blocked; options-style `defineStore('id', { state })` is blocked
- **Generated components:** `src/components/ui/` is skipped, since a component library's CLI writes it

## How package suggestions work

1. **`.claude/rules/dependencies.md`** (always loaded; `CLAUDE.md` has a short summary) tells Claude to check, in order: already installed (VueUse first) → platform built-ins (`Intl`, `structuredClone`, …) → a popular package → hand-written code. When a popular package fits, Claude stops and asks in a fixed format (package, why, alternatives, `pnpm add …` command) and waits for your answer.
2. **The Common picks table** in `.claude/rules/dependencies.md` tells Claude which package your team prefers for common needs (dates, forms, tables, charts, i18n, …).
3. **`package-manager-guard.mjs`** makes every `pnpm add / install <pkg> / remove / update` show you a confirmation prompt, even in auto-accept modes, so nothing gets installed without you. It also **blocks experimental packages outright**: prerelease tags (`@next`, `@beta`, `@rc`, …), prerelease versions (`2.0.0-beta.1`), and any tag that resolves to a prerelease — it asks the registry (`pnpm view`) which version would be installed. `0.x` versions are allowed (Vue's own `@vue/tsconfig` is `0.x`), and git or local specs get a "could not verify" note in the prompt. If you really want a prerelease, install it yourself in your terminal; the hook only guards Claude. The same check covers `pnpm dlx` and `pnpm create`. Lookups run in parallel, and if the registry is too slow the hook asks you instead of letting the install through. The prompt also flags CSS frameworks and preprocessors (Tailwind, UnoCSS, Bootstrap, Sass, …) with a heads-up, since the default is scoped CSS, and Oxfmt, since it's beta. `.claude/settings.json` also denies `npm`, `npx`, and `yarn` as permission rules, which Claude Code enforces on its own.
4. **`check-environment.mjs`** makes Claude ask about axios and VueUse at the start of any session where they're missing.

ESLint can't tell whether a view forgot to call `useTitle`; `/vue-review` checks that. ESLint can only spot *submit* buttons automatically. For other API-calling buttons (e.g. a delete button with `@click`), the loading/disabled rule lives in `CLAUDE.md` and `vue-components.md`, and `/vue-review` checks it. Some naming rules can't be checked by a linter — boolean prefixes (`is/has/can/should`), verb-first function names, plural arrays. Those live in `CLAUDE.md`, and `/vue-review` checks them.

## Third-party skills

The optional `vueuse-functions` skill mostly agrees with this kit, but it marks a few functions for automatic use that would break the architecture. `CLAUDE.md` → *Third-party skills* says this kit's rules win on any conflict, tells Claude when to consult the skill (skills only load when they look relevant, so this reduces misses), and overrides these. ESLint blocks each one too, since a skill can win over a sentence in `CLAUDE.md` mid-task:

| `vueuse-functions` says | This kit does instead |
|---|---|
| Use `useFetch` automatically, and `useAxios` whenever axios is installed | All HTTP goes through `services/<domain>.api.ts` → `@/services/http` |
| Use `createGlobalState` automatically | Always a Pinia setup store |
| Use `useUrlSearchParams` automatically | `useRouteQuery` from `@vueuse/router`, or `router.replace({ query })` — `useUrlSearchParams` writes to `window.history` behind Vue Router |

Install it from `vueuse/skills`, not `antfu/skills`: antfu's collection no longer includes it. And don't install antfu's full set (`--skill='*'`): its `antfu` skill prescribes relative imports, `ni`/`nlx` instead of pnpm, and Vitest, all of which contradict this kit.

Skills run with Claude's full permissions. Skim what you install, as the installer itself reminds you.

## Customising

- **Different Node version:** change `REQUIRED_NODE_MAJOR` in `.claude/hooks/check-environment.mjs`, and the Stack and First-time setup sections of `CLAUDE.md`.
- **Your team prefers other libraries:** edit the Common picks table in `.claude/rules/dependencies.md` (e.g. swap `dayjs` for `date-fns`). To make a package required, add it to `REQUIRED_PACKAGES` in `.claude/hooks/check-environment.mjs`, the "Required" part of `.claude/rules/dependencies.md`, and the Dependencies summary in `CLAUDE.md`.
- **A project that uses Tailwind or another styling approach:** the default is scoped CSS, and Claude never adds a CSS framework unasked. If a project deliberately uses one, `CLAUDE.md` already tells Claude to follow it; for best results, replace `.claude/rules/styling.md` with that project's conventions.
- **An API genuinely needs a key called `data`** outside `http.ts` (which is already exempt): the naming rule also flags object keys. Add `// eslint-disable-next-line id-denylist -- API field name` above that line, or remove `'data'` from `VAGUE_IDENTIFIERS` in `eslint.project-rules.ts`.
- **Claude keeps making the same mistake:** add one concrete line to the most specific rules file — or an ESLint rule in `eslint.project-rules.ts` if it can be checked mechanically.
- **Personal preferences** you don't want to commit: put them in `CLAUDE.local.md` and add it to `.gitignore`.
- Keep `CLAUDE.md` under ~200 lines; longer files are followed less reliably.
- **Check the kit for drift now and then:** run `/doctor prompt-audit` in Claude Code. It reads `CLAUDE.md`, the rules, and the skills, and reports outdated references and contradictions without changing anything.

## Notes

- Hooks run as `node <script>`, so they work on macOS, Linux, and Windows. They use the project's local `node_modules` and skip any tool that isn't installed. On Windows, the package guard also covers Claude Code's PowerShell tool.
- Claude asks before it edits `.claude/` or the ESLint config. Approve those edits only when you asked for them — they change the rules that check Claude's own work.
- If `/hooks` shows errors on an old Claude Code version, update it (`claude update`).
- On Windows, the links in `.claude/skills/` need git symlink support after cloning. If `vueuse-functions` doesn't show up in `/`, re-run the install command from step 7.
- On a fresh create-vue project, ESLint flags a few demo files: `TheWelcome.vue` (calls `fetch` directly) and `HomeView.vue` / `router/index.ts` (`../` imports). That's the rules working — delete or fix them.
