import { fileURLToPath, URL } from 'node:url'

import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

/** Same path as CONTENT_FILE_RELAY_PATH in src/services/content.api.ts. */
const CONTENT_FILE_RELAY_PATH = '/content-files'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // The file server doesn't allow cross-origin downloads, so `pnpm dev` and `pnpm preview` fetch
  // its files for the browser: /content-files/portal/… → <VITE_CONTENT_FILES_ORIGIN>/portal/…
  const contentFileRelay = env.VITE_CONTENT_FILES_ORIGIN
    ? {
        [CONTENT_FILE_RELAY_PATH]: {
          target: env.VITE_CONTENT_FILES_ORIGIN,
          changeOrigin: true,
          rewrite: (relayPath: string) => relayPath.slice(CONTENT_FILE_RELAY_PATH.length),
        },
      }
    : undefined

  return {
    plugins: [vue(), vueDevTools()],
    // vue-i18n's feature flags (see its "Optimization" guide): Composition API only, no devtools
    // in production builds.
    define: {
      __VUE_I18N_FULL_INSTALL__: true,
      __VUE_I18N_LEGACY_API__: false,
      __INTLIFY_PROD_DEVTOOLS__: false,
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: { proxy: contentFileRelay },
    preview: { proxy: contentFileRelay },
  }
})
