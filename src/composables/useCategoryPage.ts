import { computed, onScopeDispose, shallowRef, toValue, watch } from 'vue'
import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue'
import { getCategoryContents, getCategoryOverview } from '@/services/content.api'
import { isRequestCancelled, toErrorMessage } from '@/services/http'
import { useCatalogStore } from '@/stores/catalog.store'
import { useLocaleStore } from '@/stores/locale.store'
import { getWallpaperFormat } from '@/utils/wallpaper-format'
import { CATEGORY_SLUG, WALLPAPER_FORMAT } from '@/types/content'
import type { CategoryOverview, ContentItem } from '@/types/content'

/**
 * Enough for the largest category (Wallpapers: 279 items); the whole list is loaded once and
 * filtered in the browser.
 */
const CATEGORY_CONTENT_LIMIT = 500
const HOT_PICKS_SIZE = 6
const POPULAR_PICKS_SIZE = 6

export interface SubcategoryChip {
  slug: string
  title: string
}

export interface CategoryPage {
  categoryTitle: ComputedRef<string>
  subcategoryChips: ComputedRef<SubcategoryChip[]>
  hotPicks: ComputedRef<ContentItem[]>
  popularPicks: ComputedRef<ContentItem[]>
  /** True on the Wallpapers page, which shows mobile and desktop sections instead of hot picks. */
  isWallpaperCategory: ComputedRef<boolean>
  mobileWallpapers: ComputedRef<ContentItem[]>
  desktopWallpapers: ComputedRef<ContentItem[]>
  /** True on the Videos page, which shows every loaded video in one section instead of hot picks. */
  isVideoCategory: ComputedRef<boolean>
  /** True on the Games page, which shows every game in one section instead of hot picks. */
  isGameCategory: ComputedRef<boolean>
  /** The category's items, or only the selected subcategory's. */
  contentItems: ComputedRef<ContentItem[]>
  isLoadingOverview: Ref<boolean>
  isLoadingContents: Ref<boolean>
  errorMessage: Ref<string | null>
}

/**
 * Category screen: subcategory chips, then either the hot picks + popular split, or one
 * subcategory's items. The Wallpapers category splits the items by format instead, and the Videos
 * and Games categories list them all in one section.
 *
 * The category's whole list is loaded once and the chips filter it here, by each item's own
 * subcategory: the API's subcategory filter returns items from other subcategories too.
 */
export function useCategoryPage(
  categorySlug: MaybeRefOrGetter<string>,
  subcategorySlug: MaybeRefOrGetter<string | null>
): CategoryPage {
  const catalogStore = useCatalogStore()
  const localeStore = useLocaleStore()

  const categoryOverview = shallowRef<CategoryOverview | null>(null)
  /** Everything loaded for the category, before the chip filter. */
  const categoryContentItems = shallowRef<ContentItem[]>([])
  const isLoadingOverview = shallowRef(false)
  const isLoadingContents = shallowRef(false)
  const errorMessage = shallowRef<string | null>(null)
  let overviewRequest: AbortController | null = null
  let contentsRequest: AbortController | null = null

  const categoryTitle = computed(() => catalogStore.resolveCategoryTitle(toValue(categorySlug)))
  const subcategoryChips = computed<SubcategoryChip[]>(() =>
    (categoryOverview.value?.subcategories ?? []).map((subcategory) => ({
      slug: subcategory.slug,
      title: localeStore.translateSubcategory(subcategory.slug, subcategory.titles)
    }))
  )
  const isWallpaperCategory = computed(() => toValue(categorySlug) === CATEGORY_SLUG.Wallpaper)
  const isVideoCategory = computed(() => toValue(categorySlug) === CATEGORY_SLUG.Video)
  const isGameCategory = computed(() => toValue(categorySlug) === CATEGORY_SLUG.Game)
  const contentItems = computed(() => {
    const selectedSubcategorySlug = toValue(subcategorySlug)
    if (!selectedSubcategorySlug) return categoryContentItems.value
    return categoryContentItems.value.filter(
      (contentItem) => contentItem.subcategory === selectedSubcategorySlug
    )
  })
  /** With a chip selected, its items all show under one heading and Popular is hidden. */
  const hotPicks = computed(() =>
    toValue(subcategorySlug) ? contentItems.value : contentItems.value.slice(0, HOT_PICKS_SIZE)
  )
  const popularPicks = computed(() =>
    toValue(subcategorySlug)
      ? []
      : contentItems.value.slice(HOT_PICKS_SIZE, HOT_PICKS_SIZE + POPULAR_PICKS_SIZE)
  )
  const mobileWallpapers = computed(() =>
    contentItems.value.filter(
      (contentItem) => getWallpaperFormat(contentItem.id) === WALLPAPER_FORMAT.Mobile
    )
  )
  const desktopWallpapers = computed(() =>
    contentItems.value.filter(
      (contentItem) => getWallpaperFormat(contentItem.id) === WALLPAPER_FORMAT.Desktop
    )
  )

  async function loadOverview(): Promise<void> {
    overviewRequest?.abort()
    const request = new AbortController()
    overviewRequest = request
    isLoadingOverview.value = true
    try {
      categoryOverview.value = await getCategoryOverview(toValue(categorySlug), request.signal)
    } catch (error) {
      if (isRequestCancelled(error)) return
      categoryOverview.value = null
    } finally {
      if (overviewRequest === request) isLoadingOverview.value = false
    }
  }

  async function loadContents(): Promise<void> {
    contentsRequest?.abort()
    const request = new AbortController()
    contentsRequest = request
    isLoadingContents.value = true
    errorMessage.value = null
    try {
      categoryContentItems.value = await getCategoryContents(
        toValue(categorySlug),
        CATEGORY_CONTENT_LIMIT,
        request.signal
      )
    } catch (error) {
      if (isRequestCancelled(error)) return
      errorMessage.value = toErrorMessage(error)
    } finally {
      if (contentsRequest === request) isLoadingContents.value = false
    }
  }

  // Only the category triggers a reload: chips filter what's loaded, and switching language only
  // translates the titles, so the content stays the same.
  watch(
    () => toValue(categorySlug),
    () => void loadOverview(),
    { immediate: true }
  )
  watch(
    () => toValue(categorySlug),
    () => void loadContents(),
    { immediate: true }
  )

  onScopeDispose(() => {
    overviewRequest?.abort()
    contentsRequest?.abort()
  })

  return {
    categoryTitle,
    subcategoryChips,
    hotPicks,
    popularPicks,
    isWallpaperCategory,
    mobileWallpapers,
    desktopWallpapers,
    isVideoCategory,
    isGameCategory,
    contentItems,
    isLoadingOverview,
    isLoadingContents,
    errorMessage
  }
}
