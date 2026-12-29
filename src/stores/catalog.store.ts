import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
import {
  getCategoryHighlights,
  getGameHighlights,
  getPopularContents
} from '@/services/content.api'
import { toErrorMessage } from '@/services/http'
import { useAuthStore } from '@/stores/auth.store'
import { useLocaleStore } from '@/stores/locale.store'
import { CATEGORY_SLUG, SEARCH_RESULT_KIND } from '@/types/content'
import type { ContentItem, SearchResult } from '@/types/content'

const HOME_SECTION_SIZE = 6
/**
 * The home page shows 6 wallpapers of the selected type (mobile or desktop), so it loads a larger
 * mixed batch to have enough of each.
 */
const HOME_WALLPAPER_POOL_SIZE = 60
/** Trending suggestions shown in the search panel before the user types. */
const TRENDING_SEARCH_SIZE = 3
/** Each category's locale key (plural, e.g. Games / Permainan), looked up when the name is shown. */
const CATEGORY_TITLES: Partial<Record<string, { translationKey: string; englishTitle: string }>> = {
  [CATEGORY_SLUG.Game]: { translationKey: 'games', englishTitle: 'Games' },
  [CATEGORY_SLUG.Video]: { translationKey: 'videos', englishTitle: 'Videos' },
  [CATEGORY_SLUG.Wallpaper]: { translationKey: 'wallpapers', englishTitle: 'Wallpapers' }
}

export const useCatalogStore = defineStore('catalog', () => {
  const authStore = useAuthStore()
  const localeStore = useLocaleStore()

  const homeGames = shallowRef<ContentItem[]>([])
  const homeVideos = shallowRef<ContentItem[]>([])
  const homeWallpapers = shallowRef<ContentItem[]>([])
  const trendingItems = shallowRef<SearchResult[]>([])
  const isLoadingTrending = shallowRef(false)
  const isLoadingMediaHotPicks = shallowRef(false)
  const isLoadingHomeSections = shallowRef(false)
  /** One error per home section, so a failed list shows its error only in its own section. */
  const gamesErrorMessage = shallowRef<string | null>(null)
  const videosErrorMessage = shallowRef<string | null>(null)
  const wallpapersErrorMessage = shallowRef<string | null>(null)

  /** Polish `nth` gateway subscribers get operator-specific titles from the `<key>_nth` translations. */
  const usesOperatorTitles = computed(
    () =>
      authStore.gatewayCode === 'nth' &&
      authStore.countryCode === 'poland' &&
      localeStore.language === 'polish'
  )
  const popularTitle = computed(() =>
    usesOperatorTitles.value
      ? localeStore.t('popular_nth', localeStore.t('popular', 'Popular'))
      : localeStore.t('popular', 'Popular')
  )

  /** The category's name in the current language; an unknown category keeps its English slug. */
  function resolveCategoryTitle(categorySlug: string): string {
    const categoryTitle = CATEGORY_TITLES[categorySlug]
    const displayTitle = categoryTitle
      ? localeStore.t(categoryTitle.translationKey, categoryTitle.englishTitle)
      : categorySlug
    if (!usesOperatorTitles.value) return displayTitle
    return localeStore.t(`${categorySlug.toLowerCase()}_nth`, displayTitle)
  }

  async function fetchHomeSections(): Promise<void> {
    isLoadingHomeSections.value = true
    gamesErrorMessage.value = null
    try {
      homeGames.value = await getGameHighlights(HOME_SECTION_SIZE)
    } catch (error) {
      gamesErrorMessage.value = toErrorMessage(error)
    } finally {
      isLoadingHomeSections.value = false
    }
  }

  /** Video and wallpaper hot picks for the home page; each list fails (and shows its error) on its own. */
  async function fetchMediaHotPicks(): Promise<void> {
    isLoadingMediaHotPicks.value = true
    videosErrorMessage.value = null
    wallpapersErrorMessage.value = null
    const [videosResult, wallpapersResult] = await Promise.allSettled([
      getCategoryHighlights(CATEGORY_SLUG.Video, HOME_SECTION_SIZE),
      getCategoryHighlights(CATEGORY_SLUG.Wallpaper, HOME_WALLPAPER_POOL_SIZE)
    ])
    if (videosResult.status === 'fulfilled') homeVideos.value = videosResult.value
    else videosErrorMessage.value = toErrorMessage(videosResult.reason)
    if (wallpapersResult.status === 'fulfilled') homeWallpapers.value = wallpapersResult.value
    else wallpapersErrorMessage.value = toErrorMessage(wallpapersResult.reason)
    isLoadingMediaHotPicks.value = false
  }

  /** Reloads the trending suggestions; the last ones stay on screen until the new ones arrive. */
  async function fetchTrendingItems(): Promise<void> {
    if (isLoadingTrending.value) return
    isLoadingTrending.value = true
    try {
      const popularItems = await getPopularContents(TRENDING_SEARCH_SIZE)
      trendingItems.value = popularItems.map((popularItem) => ({
        id: popularItem.id,
        title: popularItem.title,
        thumbnailUrl: popularItem.iconUrl,
        kind: popularItem.isHtml5Game ? SEARCH_RESULT_KIND.Game : SEARCH_RESULT_KIND.Other
      }))
    } catch {
      // Suggestions are optional: if they fail, the search panel just shows none.
      trendingItems.value = []
    } finally {
      isLoadingTrending.value = false
    }
  }

  function $reset(): void {
    trendingItems.value = []
    isLoadingTrending.value = false
    homeGames.value = []
    homeVideos.value = []
    homeWallpapers.value = []
    isLoadingMediaHotPicks.value = false
    isLoadingHomeSections.value = false
    gamesErrorMessage.value = null
    videosErrorMessage.value = null
    wallpapersErrorMessage.value = null
  }

  return {
    homeGames,
    homeVideos,
    homeWallpapers,
    trendingItems,
    isLoadingTrending,
    isLoadingMediaHotPicks,
    isLoadingHomeSections,
    gamesErrorMessage,
    videosErrorMessage,
    wallpapersErrorMessage,
    usesOperatorTitles,
    popularTitle,
    resolveCategoryTitle,
    fetchHomeSections,
    fetchMediaHotPicks,
    fetchTrendingItems,
    $reset
  }
})
