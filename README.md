# Apps4all

The Apps4all subscriber portal: games, videos and wallpapers for mobile-operator subscribers. It's a Vue 3 single-page app that replaces the old Apps4all site and keeps its addresses and storage keys, so old links and signed-in subscribers keep working.

## Requirements

- **Node.js 24.** It's pinned in `.nvmrc` and `engines.node`, and `engineStrict` makes pnpm refuse other versions.
- **pnpm.** The exact version is in `packageManager` in `package.json`. Don't use npm or yarn.

```sh
nvm use          # or: fnm use (reads .nvmrc)
pnpm install
cp .env.example .env   # then fill in VITE_CONTENT_API_TOKEN
pnpm dev
```

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Starts the dev server with hot reload |
| `pnpm build` | Type-checks, then builds for production into `dist/` |
| `pnpm preview` | Serves the production build locally |
| `pnpm type-check` | Runs `vue-tsc` |
| `pnpm lint` | Runs oxlint and ESLint with autofix on the whole project |
| `pnpm format` | Formats `src/` with Oxfmt |

## Environment variables

Every variable is a `VITE_` variable, so it ships in the browser bundle: never put a secret in one.

| Variable | Used for |
|---|---|
| `VITE_API_BASE_URL` | The content API: lists, details, notifications and domain settings |
| `VITE_CONTENT_API_TOKEN` | The content API's access token, which is public |
| `VITE_SUBSCRIPTION_API_BASE_URL` | The subscription API: sign-in by auth code or MSISDN, and unsubscribe |
| `VITE_ASSETS_BASE_URL` | The S3 bucket that holds `country_list.json` (dialling prefixes for the login form) |
| `VITE_DEV_SITE_DOMAIN` | The site domain to act as on `localhost`, for example `eg.291.apps4all.vip` |
| `VITE_CONTENT_FILES_ORIGIN` | The file server for wallpaper and video downloads (see [Downloads](#downloads)) |

When you add a variable, also declare it in `env.d.ts`.

## How the site works

### One build, many sites

The same build serves every operator site. The hostname says which site it is: `<country code>.<gcid>.apps4all.vip`.

- The country code (`eg`) picks the default language and the MSISDN dialling prefix.
- The gcid (`291`) identifies the operator campaign. It defaults to `269` when the hostname has none.

On `localhost` the app uses `VITE_DEV_SITE_DOMAIN` instead. See `src/utils/site-context.ts`.

### Subscribers and sign-in

Every page except the privacy policy and "Page not found" needs an active subscription. Visitors without one are sent to `/subscribe`. There are two ways in:

- **Auth-code link.** A marketing link carries the subscriber's code as the only path segment, for example `/123ab`. `AuthCodeView` checks it and signs them in.
- **MSISDN login.** On `/subscribe`, the subscriber types their phone number, which starts with the country's prefix. The app checks the number against the site's gcid.

Both checks call the subscription API's `/auth` endpoint (`src/services/subscription.api.ts`). The session lives in `localStorage` under the old site's keys (`userTokenID_a4all` and the others), and is checked again once per page load.

Unsubscribing calls the operator's unsubscribe API (`/unsub`) when the domain's settings allow it (`is_unsub`). gcid `379` always calls it, because its domain isn't in the domain list. Otherwise the subscriber is told their subscription is still active. The operator can answer in three ways:

- **Unsubscribed.** The subscriber is signed out.
- **Pending** (`202` or `Nonimmediate Unsub`). The app says a confirmation SMS will follow, and signs the subscriber out.
- **SMS needed** (`data.redirect_url`). The app opens the `sms:` link with the message in capitals, and the subscriber stays signed in until they send it.

### Categories

There are three categories: Games, Videos and Wallpapers. The API names them in English (`Game`, `Video`, `Wallpaper`), and the same names are the route slugs (`/category/Game`). They're fixed in `CATEGORY_SLUG` in `src/types/content.ts`, so the app doesn't fetch a category list. Their names on screen come from the locale files and are translated when shown (`catalogStore.resolveCategoryTitle`).

Each category page lists its subcategories as chips (`?sub=` in the URL). The Wallpapers page can be filtered to mobile or desktop wallpapers with `?format=`.

### Content details

A content card opens `ContentDetailDialog` and adds the content's id to the URL (`?app=123`), so the dialog can be shared and survives a reload. The old share links (`/detail/123`) redirect to it. A game's Play button opens `/play/:contentId`.

### Downloads

The wallpaper and video file server doesn't allow cross-origin downloads, so the browser fetches files through this site's `/content-files` path:

- In development, `pnpm dev` and `pnpm preview` relay it to `VITE_CONTENT_FILES_ORIGIN` (see `vite.config.ts`).
- In production, the hosting must relay `/content-files/*` to the same server.

### Languages

Translations are in `src/locales/`, one JSON file per language. Keys are flat, with values like `"games": "Games"`.

- English is built into the bundle, and every other language loads when it's first picked.
- The chosen language is stored in `localStorage` as `pt_language`. Arabic switches the page to right-to-left.
- Each file's `privacy_policy` key holds that language's privacy policy as HTML.
- Polish sites on the `nth` gateway use operator-specific titles (`<category>_nth` keys).

To add a language, add its JSON file and its entries in `src/types/locale.ts` and `src/utils/language.ts`.

## Project structure

```
src/
├── assets/styles/     tokens.css (design tokens) and base.css, imported once in main.ts
├── components/
│   ├── base/          generic building blocks: BaseButton, BaseDialog, BaseSafeHtml…
│   ├── content/       cards, grids, sections, search, the detail dialog and its game/video/wallpaper parts
│   ├── layout/        app shell: header, sidebar, navigation drawer, footer, page-loading overlay
│   ├── locale/        the language menu
│   ├── notifications/ the notifications menu and panel
│   └── subscription/  the MSISDN login form and the unsubscribe dialog
├── composables/       reactive logic: category pages, content details, search, downloads, page title
├── layouts/           DefaultLayout (the portal) and AuthLayout (the login page)
├── locales/           vue-i18n setup and one JSON file per language
├── router/            routes, and guards for subscription and page loading
├── services/          http.ts (the only HTTP client), content.api.ts, subscription.api.ts, country.api.ts
├── stores/            Pinia stores: auth, catalog, content search, content previews, locale, notifications, page loading
├── types/             shared types, one file per domain
├── utils/             pure helpers: site context, auth codes, language, search highlighting…
└── views/             one screen per route
```

The data flows view or component → store or composable → service → `http.ts`. Only `http.ts` imports axios.

## Conventions

The coding rules are in `CLAUDE.md` and `.claude/rules/`: the folder layout, naming, the layers that may import each other, styling and dependencies. ESLint enforces most of them (`eslint.project-rules.ts`).

## Recommended setup

- [VS Code](https://code.visualstudio.com/) with [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar).
- Vue.js devtools for [Chromium browsers](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd) or [Firefox](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/). `pnpm dev` also includes them in the page (`vite-plugin-vue-devtools`).