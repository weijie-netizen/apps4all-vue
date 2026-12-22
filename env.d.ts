/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string
  readonly VITE_CONTENT_API_TOKEN: string
  readonly VITE_SUBSCRIPTION_API_BASE_URL: string
  readonly VITE_ASSETS_BASE_URL: string
  readonly VITE_DEV_SITE_DOMAIN?: string
  /** Server the wallpaper and video files are on; downloads from it go through /content-files. */
  readonly VITE_CONTENT_FILES_ORIGIN?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
