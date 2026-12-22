// Project conventions enforced by ESLint (mirrors CLAUDE.md and .claude/rules/).
// Wire it up as the LAST entry in eslint.config.ts — see HOW-TO-USE.md.
// (eslint-plugin-oxlint switches off ESLint rules that oxlint also runs; entries after it are safe.)
import type { Linter } from 'eslint'

interface ImportRestriction {
  group?: string[]
  regex?: string
  message: string
}

const layerImports = (layerName: string): string[] => [`@/${layerName}`, `@/${layerName}/**`]

const NO_PARENT_RELATIVE_IMPORTS: ImportRestriction = {
  group: ['../*', '../**'],
  message: 'Use the @/ alias instead of ../ imports (same-folder ./ imports are fine).',
}
const NO_AXIOS_OUTSIDE_CLIENT: ImportRestriction = {
  group: ['axios', 'axios/**'],
  message: 'Only src/services/http.ts imports axios. Use the http helpers from @/services/http.',
}
const NO_OTHER_HTTP_LIBRARIES: ImportRestriction = {
  group: ['ky', 'ofetch', 'got', 'superagent', 'node-fetch', 'cross-fetch'],
  message: 'This project uses axios, through @/services/http.',
}
const NO_FRAMEWORK: ImportRestriction = {
  group: ['vue', 'vue-router', 'pinia', '@vueuse/*'],
  message: 'This layer must stay framework-free (no Vue, VueUse, Vue Router, or Pinia imports).',
}
// Public, documented APIs only (.claude/rules/dependencies.md → Use only public, documented APIs).
const NO_INTERNAL_MODULES: ImportRestriction = {
  group: [
    '@vue/runtime-core',
    '@vue/runtime-dom',
    '@vue/reactivity',
    '@vue/shared',
    '@vue/compiler-*',
    '@vue/server-renderer',
    'vue/compiler-sfc',
    '@vueuse/shared',
    '@vueuse/core/**',
    'axios/lib/**',
    'axios/unsafe/**',
    '*/dist/**',
    '@*/*/dist/**',
    // Stylesheets a package's docs tell you to import (e.g. '@vuepic/vue-datepicker/dist/main.css') are fine.
    '!*/dist/**/*.css',
    '!@*/*/dist/**/*.css',
  ],
  message:
    "Internal module — not part of the package's documented public API. Import from the public entry (vue, vue-router, pinia, @vueuse/core, axios).",
}
const NO_EXPERIMENTAL_MODULES: ImportRestriction = {
  group: ['vue-router/experimental', 'vue-router/experimental/**'],
  message: 'Experimental entry point — not stable. Only use it if the user explicitly asks for it.',
}

// Views and layouts are always lazy-loaded. no-restricted-imports only checks static imports,
// so this bans `import X from '@/views/…'` while allowing `() => import('@/views/…')`.
const NO_EAGER_ROUTE_COMPONENTS: ImportRestriction = {
  group: ['@/views', '@/views/**', '@/layouts', '@/layouts/**'],
  message:
    "Views and layouts are always lazy-loaded route components: `component: () => import('@/views/…')` or `() => import('@/layouts/…')` in routes. Load eagerly only if the user asked.",
}

// Dialogs, modals, and drawers start hidden, so their code loads only when first opened.
// Generic Base* shells (BaseDialog) are fine to import: the real dialogs that use them are lazy.
const NO_EAGER_HIDDEN_COMPONENTS: ImportRestriction & { caseSensitive: boolean } = {
  group: ['**/*Dialog.vue', '**/*Modal.vue', '**/*Drawer.vue', '!**/Base*.vue'],
  caseSensitive: true,
  message:
    "Dialogs, modals, and drawers load only when opened: `const OrderDetailsDialog = defineAsyncComponent(() => import('./OrderDetailsDialog.vue'))`, rendered with v-if.",
}

// Base components are props in, events out: the only components they import are other base components.
const NO_NON_BASE_COMPONENTS: ImportRestriction = {
  regex: '^@/components/(?!base/)',
  message: 'Base components (components/base/) may only import other base components.',
}

// Only main.ts (and src/router/ itself) may import the router instance.
const NO_ROUTER_INSTANCE: ImportRestriction = {
  group: ['@/router', '@/router/**'],
  message: 'Use useRouter() / useRoute() from vue-router instead of importing the router instance. Only main.ts imports @/router.',
}

const forbidLayers = (layerNames: string[], message: string): ImportRestriction => ({
  group: layerNames.flatMap(layerImports),
  message,
})

// VueUse functions that bypass this project's architecture. The vueuse-functions skill marks some of
// these for automatic use, so they are blocked here (CLAUDE.md → Third-party skills explains why).
const DATA_FETCHING_MESSAGE =
  'HTTP goes component → store/composable → services/<domain>.api.ts → @/services/http. No VueUse data fetching.'
const GLOBAL_STATE_MESSAGE = 'Shared state is always a Pinia setup store in src/stores/ — not createGlobalState.'
const URL_STATE_MESSAGE =
  'useUrlSearchParams writes to window.history behind Vue Router. Use useRouteQuery from @vueuse/router or router.replace({ query }).'
const PAGE_TITLE_MESSAGE =
  'Only views set the page title: call usePageTitle from @/composables/usePageTitle in the view (routing.md → Page titles).'

const RESTRICTED_NAMED_IMPORTS = [
  {
    name: 'vue',
    importNames: ['getCurrentInstance'],
    message:
      'getCurrentInstance is an internal API (not in the Vue docs). Use props, emits, useAttrs(), useSlots(), useTemplateRef(), or provide/inject.',
  },
  { name: '@vueuse/core', importNames: ['useFetch', 'createFetch'], message: DATA_FETCHING_MESSAGE },
  { name: '@vueuse/core', importNames: ['createGlobalState'], message: GLOBAL_STATE_MESSAGE },
  { name: '@vueuse/core', importNames: ['useUrlSearchParams'], message: URL_STATE_MESSAGE },
  { name: '@vueuse/integrations', importNames: ['useAxios'], message: DATA_FETCHING_MESSAGE },
  { name: '@vueuse/integrations/useAxios', message: DATA_FETCHING_MESSAGE },
]

// useTitle is allowed in src/composables/usePageTitle.ts only; views call usePageTitle.
const PAGE_TITLE_IMPORT = { name: '@vueuse/core', importNames: ['useTitle'], message: PAGE_TITLE_MESSAGE }

interface ImportRestrictionOptions {
  allowRouterInstance?: boolean
  allowPageTitle?: boolean
}

const buildImportRestrictions = (options: ImportRestrictionOptions, restrictions: ImportRestriction[]): Linter.RuleEntry => [
  'error',
  {
    paths: options.allowPageTitle ? RESTRICTED_NAMED_IMPORTS : [...RESTRICTED_NAMED_IMPORTS, PAGE_TITLE_IMPORT],
    patterns: [
      NO_PARENT_RELATIVE_IMPORTS,
      NO_AXIOS_OUTSIDE_CLIENT,
      NO_OTHER_HTTP_LIBRARIES,
      NO_INTERNAL_MODULES,
      NO_EXPERIMENTAL_MODULES,
      NO_EAGER_ROUTE_COMPONENTS,
      NO_EAGER_HIDDEN_COMPONENTS,
      ...(options.allowRouterInstance ? [] : [NO_ROUTER_INSTANCE]),
      ...restrictions,
    ],
  },
]

const restrictImports = (...restrictions: ImportRestriction[]): Linter.RuleEntry =>
  buildImportRestrictions({}, restrictions)

// Browser APIs that VueUse wraps with automatic cleanup and SSR safety.
const useVueUse = (composableName: string): string =>
  `Use ${composableName} from @vueuse/core (in a component, composable, or store). If VueUse isn't installed, ask the user first.`

const RESTRICTED_GLOBALS = [
  { name: 'fetch', message: 'Use the http helpers from @/services/http (axios).' },
  { name: 'localStorage', message: useVueUse('useLocalStorage') },
  { name: 'sessionStorage', message: useVueUse('useSessionStorage') },
  { name: 'matchMedia', message: useVueUse('useMediaQuery / useBreakpoints') },
  { name: 'setInterval', message: useVueUse('useIntervalFn') },
  { name: 'IntersectionObserver', message: useVueUse('useIntersectionObserver') },
  { name: 'ResizeObserver', message: useVueUse('useResizeObserver') },
  { name: 'MutationObserver', message: useVueUse('useMutationObserver') },
]

const RESTRICTED_PROPERTIES = [
  ...['window', 'document'].flatMap((objectName) =>
    ['addEventListener', 'removeEventListener'].map((propertyName) => ({
      object: objectName,
      property: propertyName,
      message: useVueUse('useEventListener'),
    })),
  ),
  { object: 'window', property: 'localStorage', message: useVueUse('useLocalStorage') },
  { object: 'window', property: 'sessionStorage', message: useVueUse('useSessionStorage') },
  { object: 'window', property: 'matchMedia', message: useVueUse('useMediaQuery / useBreakpoints') },
  { object: 'window', property: 'setInterval', message: useVueUse('useIntervalFn') },
  { object: 'navigator', property: 'clipboard', message: useVueUse('useClipboard') },
  ...['window', 'globalThis'].map((objectName) => ({
    object: objectName,
    property: 'fetch',
    message: 'Use the http helpers from @/services/http (axios).',
  })),
  { object: 'document', property: 'title', message: PAGE_TITLE_MESSAGE },
]

const VAGUE_IDENTIFIERS = [
  'data', 'info', 'item', 'obj', 'val', 'res', 'err', 'temp', 'tmp', 'cb', 'foo', 'bar', 'stuff', 'thing',
]

const config: Linter.Config[] = [
  // Components generated by a component library's CLI follow that library's conventions, not ours.
  { name: 'app/generated-ui-components', ignores: ['src/components/ui/**'] },
  {
    name: 'app/project-conventions',
    files: ['src/**/*.{vue,ts}'],
    rules: {
      // --- Vue SFCs ---
      'vue/component-api-style': ['error', ['script-setup']],
      'vue/block-lang': ['error', { script: { lang: 'ts' } }],
      'vue/block-order': ['error', { order: ['script', 'template', 'style'] }],
      'vue/define-macros-order': [
        'error',
        { order: ['defineProps', 'defineEmits', 'defineModel', 'defineSlots'] },
      ],
      'vue/define-props-declaration': ['error', 'type-based'],
      'vue/define-emits-declaration': ['error', 'type-literal'],
      'vue/component-name-in-template-casing': ['error', 'PascalCase', { registeredComponentsOnly: false }],
      'vue/custom-event-name-casing': ['error', 'camelCase'],
      'vue/attribute-hyphenation': ['error', 'always'],
      'vue/v-on-event-hyphenation': ['error', 'always', { autofix: true }],
      'vue/prefer-use-template-ref': 'error',
      'vue/no-v-html': 'error',
      'vue/html-button-has-type': 'error',
      'vue/no-unused-refs': 'error',
      'vue/max-lines-per-block': ['warn', { script: 150, template: 120, skipBlankLines: true }],

      // --- Clickable elements, API-calling buttons, and experimental built-ins ---
      'vue/no-restricted-syntax': [
        'error',
        {
          // Dialogs are native <dialog> elements (BaseDialog): v-show would create them on page load,
          // and hiding an open <dialog> with CSS leaves the page behind it inert. Base* shells included.
          selector:
            "VElement[rawName=/(Dialog|Modal|Drawer)$/] > VStartTag > VAttribute[directive=true][key.name.name='show']",
          message:
            'Dialogs, modals, and drawers never use v-show: open them with v-if. To keep state between openings, use v-if="hasOpened…" with v-model:open (vue-components.md → Components that start hidden).',
        },
        {
          selector: 'VElement[rawName=/^(Suspense|suspense)$/]',
          message:
            '<Suspense> is experimental (Vue docs). Handle loading states with the pending flags from stores or composables instead.',
        },
        {
          // @click on non-interactive elements. No exceptions: a dialog's backdrop click lands on the <dialog> itself.
          selector:
            "VElement[rawName=/^(div|span|p|li|td|tr|img|i|section|article|header|footer|label)$/] > VStartTag > VAttribute[directive=true][key.name.name='on'][key.argument.name='click']",
          message:
            'Clickable elements must be a <button> (actions), <a href> or <RouterLink> (navigation) so they get the pointer cursor, keyboard support, and a disabled state. For click-outside, use onClickOutside from @vueuse/core.',
        },
        {
          selector:
            "VElement[rawName='a'] > VStartTag:not(:has(VAttribute[directive=false][key.name='href'])):not(:has(VAttribute[directive=true][key.argument.name='href']))",
          message:
            '<a> needs an href so it shows the pointer cursor and works as a link (use <RouterLink> for app routes). For actions, use a <button> styled as a link.',
        },
        {
          selector:
            "VElement[rawName='button'] > VStartTag:has(VAttribute[directive=false][key.name='type'][value.value='submit']):not(:has(VAttribute[directive=true][key.argument.name='disabled']):has(VAttribute[directive=true][key.argument.name='aria-busy']))",
          message:
            'Submit buttons must bind :disabled and :aria-busy to the request\'s pending flag (e.g. isCreatingOrder) so they show loading and cannot be double-clicked.',
        },
        {
          selector:
            "VElement[rawName='BaseButton'] > VStartTag:has(VAttribute[directive=false][key.name='type'][value.value='submit']):not(:has(VAttribute[directive=true][key.argument.name=/^(is-loading|isLoading)$/]))",
          message:
            'Bind :is-loading to the request\'s pending flag (e.g. :is-loading="isCreatingOrder") so the button shows a spinner and cannot be double-clicked.',
        },
      ],

      // --- TypeScript ---
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'separate-type-imports' }],
      'no-restricted-syntax': [
        'error',
        { selector: 'TSEnumDeclaration', message: 'Use a const object + union type instead of enum.' },
        {
          selector: "Property[key.name='meta'] > ObjectExpression > Property[key.name='layout']",
          message: 'Layouts come from nested routes: make the layout a parent route and the pages its children (routing.md → Layouts).',
        },
        {
          selector: "MemberExpression[property.name='layout'][object.type='MemberExpression'][object.property.name='meta']",
          message: 'Layouts come from nested routes, not meta.layout — App.vue renders only <RouterView /> (routing.md → Layouts).',
        },
        {
          selector: "CallExpression[callee.name='defineStore'][arguments.1.type='ObjectExpression']",
          message: "Use setup-store syntax: defineStore('id', () => { ... }), not an options object.",
        },
      ],

      // --- Meaningful names ---
      'id-length': [
        'error',
        { min: 2, exceptions: ['i', 'j', 'x', 'y', 'T', '_'], properties: 'never' },
      ],
      'id-denylist': ['error', ...VAGUE_IDENTIFIERS],
      '@typescript-eslint/naming-convention': [
        'error',
        { selector: 'typeLike', format: ['PascalCase'] },
        { selector: 'interface', format: ['PascalCase'], custom: { regex: '^I[A-Z]', match: false } },
        { selector: 'class', format: ['PascalCase'] },
        { selector: 'function', format: ['camelCase'], leadingUnderscore: 'allow', filter: { regex: '^\\$', match: false } },
        { selector: 'variable', format: ['camelCase', 'UPPER_CASE', 'PascalCase'], leadingUnderscore: 'allow' },
        { selector: 'parameter', format: ['camelCase'], leadingUnderscore: 'allow' },
      ],

      // --- Data flow and VueUse-first ---
      'no-restricted-globals': ['error', ...RESTRICTED_GLOBALS],
      'no-restricted-properties': ['error', ...RESTRICTED_PROPERTIES],
      'no-restricted-imports': restrictImports(),
    },
  },

  // --- Layer boundaries (later blocks override earlier ones for the same files) ---
  {
    name: 'app/layer-views',
    files: ['src/views/**/*.{vue,ts}'],
    rules: {
      'no-restricted-imports': restrictImports(
        forbidLayers(['services'], 'Views get data through stores or composables, not services.'),
      ),
    },
  },
  {
    name: 'app/layer-layouts',
    files: ['src/layouts/**/*.{vue,ts}', 'src/App.vue'],
    rules: {
      'no-restricted-imports': restrictImports(
        forbidLayers(['services'], 'Layouts and App.vue get data through stores or composables, not services.'),
      ),
    },
  },
  {
    name: 'app/layer-components',
    files: ['src/components/**/*.{vue,ts}'],
    rules: {
      'no-restricted-imports': restrictImports(
        forbidLayers(['views'], 'Components must not import views.'),
        forbidLayers(['services'], 'Components get data through stores or composables, not services.'),
      ),
    },
  },
  {
    name: 'app/layer-components-base',
    files: ['src/components/base/**/*.{vue,ts}'],
    rules: {
      'no-restricted-imports': restrictImports(
        forbidLayers(
          ['views', 'services', 'stores'],
          'Base components (components/base/) are props in, events out: no stores, services, or views.',
        ),
        NO_NON_BASE_COMPONENTS,
      ),
    },
  },
  {
    name: 'app/layer-composables',
    files: ['src/composables/**/*.ts'],
    rules: {
      'no-restricted-imports': restrictImports(
        forbidLayers(['views', 'components'], 'Composables must not import components or views.'),
      ),
    },
  },
  {
    // The one place that calls useTitle: it adds the app name (PAGE_TITLE_TEMPLATE) for every view.
    name: 'app/page-title',
    files: ['src/composables/usePageTitle.ts'],
    rules: {
      'no-restricted-imports': buildImportRestrictions({ allowPageTitle: true }, [
        forbidLayers(['views', 'components'], 'Composables must not import components or views.'),
      ]),
    },
  },
  {
    name: 'app/layer-stores',
    files: ['src/stores/**/*.ts'],
    rules: {
      'no-restricted-imports': restrictImports(
        forbidLayers(
          ['views', 'components', 'composables'],
          'Stores may only import services, utils, and types.',
        ),
      ),
    },
  },
  {
    name: 'app/layer-services',
    files: ['src/services/**/*.ts'],
    rules: {
      'no-restricted-imports': restrictImports(
        NO_FRAMEWORK,
        forbidLayers(
          ['views', 'components', 'composables', 'stores'],
          'Services may only import @/services/http, utils, and types. Stores call services, not the other way round.',
        ),
      ),
    },
  },
  {
    name: 'app/layer-utils',
    files: ['src/utils/**/*.ts'],
    rules: {
      'no-restricted-imports': restrictImports(
        NO_FRAMEWORK,
        forbidLayers(
          ['views', 'components', 'composables', 'stores', 'services'],
          'Utils are pure functions: they may only import other utils and types.',
        ),
      ),
    },
  },
  {
    name: 'app/layer-types',
    files: ['src/types/**/*.ts'],
    rules: {
      'no-restricted-imports': restrictImports(
        forbidLayers(
          ['views', 'components', 'composables', 'stores', 'services'],
          'Type files may only import other types.',
        ),
      ),
    },
  },

  // The one place allowed to import axios.
  {
    name: 'app/http-client',
    files: ['src/services/http.ts'],
    rules: {
      // http.ts is the one file that reads axios's `data` field.
      'id-denylist': 'off',
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            NO_PARENT_RELATIVE_IMPORTS,
            NO_OTHER_HTTP_LIBRARIES,
            NO_INTERNAL_MODULES,
            NO_EXPERIMENTAL_MODULES,
            NO_ROUTER_INSTANCE,
            NO_FRAMEWORK,
            forbidLayers(['views', 'components', 'composables', 'stores'], 'http.ts may only import utils and types.'),
          ],
        },
      ],
    },
  },

  // The router's own files may import the router instance; they lazy-load views and layouts and use stores in guards.
  {
    name: 'app/router',
    files: ['src/router/**/*.ts'],
    rules: {
      'no-restricted-imports': buildImportRestrictions({ allowRouterInstance: true }, [
        forbidLayers(
          ['components', 'composables', 'services'],
          'The router lazy-loads views and layouts and uses stores in guards — nothing else.',
        ),
      ]),
    },
  },

  // main.ts wires the app together: it imports the router instance and registers the http handlers.
  {
    name: 'app/main',
    files: ['src/main.ts'],
    rules: { 'no-restricted-imports': buildImportRestrictions({ allowRouterInstance: true }, []) },
  },

  // The one file allowed to use v-html: it sanitizes with DOMPurify first (vue-components.md → Rendering HTML).
  {
    name: 'app/safe-html',
    files: ['src/components/base/BaseSafeHtml.vue'],
    rules: { 'vue/no-v-html': 'off' },
  },

  // Existing test files (if any) may import the file under test relatively and mock fetch.
  {
    name: 'app/test-files',
    files: ['src/**/__tests__/**/*.ts', 'src/**/*.{spec,test}.ts'],
    rules: { 'no-restricted-imports': 'off', 'no-restricted-globals': 'off', 'no-restricted-properties': 'off' },
  },
]

export default config
