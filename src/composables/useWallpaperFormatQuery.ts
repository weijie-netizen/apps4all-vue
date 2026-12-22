import { computed } from 'vue'
import type { ComputedRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useLocaleStore } from '@/stores/locale.store'
import {
  getWallpaperFormat,
  isWallpaperFormat,
  WALLPAPER_FORMAT_TITLES
} from '@/utils/wallpaper-format'
import { WALLPAPER_FORMAT } from '@/types/content'
import type { ContentItem, WallpaperFormat } from '@/types/content'

/** Query key holding the selected wallpaper type, the same one the Wallpapers page uses. */
const WALLPAPER_FORMAT_QUERY_KEY = 'format'

export interface WallpaperFormatQuery {
  /** Mobile unless the address says `?format=desktop`. */
  selectedWallpaperFormat: ComputedRef<WallpaperFormat>
  selectWallpaperFormat: (wallpaperFormat: WallpaperFormat) => Promise<void>
  /** Only the wallpapers of the selected type, in their original order. */
  keepSelectedWallpaperFormat: (wallpapers: ContentItem[]) => ContentItem[]
  /** "Mobile Wallpapers" / "Desktop Wallpapers" in the visitor's language. */
  wallpaperFormatLabels: ComputedRef<Record<WallpaperFormat, string>>
}

/**
 * The Mobile / Desktop Wallpapers choice on pages that show a wallpaper section (Home, Popular).
 * Kept in the address so a refresh or a shared link shows the same type; mobile is the default
 * and keeps the address clean.
 */
export function useWallpaperFormatQuery(): WallpaperFormatQuery {
  const route = useRoute()
  const router = useRouter()
  const localeStore = useLocaleStore()

  const wallpaperFormatLabels = computed<Record<WallpaperFormat, string>>(() => {
    const translateFormatTitle = (wallpaperFormat: WallpaperFormat): string => {
      const { translationKey, fallbackTitle } = WALLPAPER_FORMAT_TITLES[wallpaperFormat]
      return localeStore.t(translationKey, fallbackTitle)
    }
    return {
      [WALLPAPER_FORMAT.Mobile]: translateFormatTitle(WALLPAPER_FORMAT.Mobile),
      [WALLPAPER_FORMAT.Desktop]: translateFormatTitle(WALLPAPER_FORMAT.Desktop)
    }
  })

  const selectedWallpaperFormat = computed<WallpaperFormat>(() => {
    const formatQuery = route.query[WALLPAPER_FORMAT_QUERY_KEY]
    return isWallpaperFormat(formatQuery) ? formatQuery : WALLPAPER_FORMAT.Mobile
  })

  async function selectWallpaperFormat(wallpaperFormat: WallpaperFormat): Promise<void> {
    const formatQuery = wallpaperFormat === WALLPAPER_FORMAT.Mobile ? undefined : wallpaperFormat
    await router.replace({ query: { ...route.query, [WALLPAPER_FORMAT_QUERY_KEY]: formatQuery } })
  }

  function keepSelectedWallpaperFormat(wallpapers: ContentItem[]): ContentItem[] {
    return wallpapers.filter(
      (wallpaper) => getWallpaperFormat(wallpaper.id) === selectedWallpaperFormat.value
    )
  }

  return {
    selectedWallpaperFormat,
    selectWallpaperFormat,
    keepSelectedWallpaperFormat,
    wallpaperFormatLabels
  }
}
