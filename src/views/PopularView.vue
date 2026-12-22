<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import ContentGrid from '@/components/content/ContentGrid.vue'
import ContentSection from '@/components/content/ContentSection.vue'
import WallpaperFormatButtons from '@/components/content/WallpaperFormatButtons.vue'
import { useContentList } from '@/composables/useContentList'
import { usePageLoading } from '@/composables/usePageLoading'
import { usePageTitle } from '@/composables/usePageTitle'
import { useWallpaperFormatQuery } from '@/composables/useWallpaperFormatQuery'
import { useCatalogStore } from '@/stores/catalog.store'
import { useLocaleStore } from '@/stores/locale.store'
import { CATEGORY_SLUG, WALLPAPER_FORMAT } from '@/types/content'
import type { RouteLocationRaw } from 'vue-router'
import type { CategorySlug, ContentItem } from '@/types/content'

interface PopularSection {
  key: string
  title: string
  contentItems: ContentItem[]
  /** Before the Mobile / Desktop filter; a section shows when its category has any items. */
  categoryItemCount: number
  /** The wallpaper section gets the Mobile / Desktop Wallpapers buttons. */
  isWallpaperSection: boolean
  viewMoreLocation: RouteLocationRaw | null
}

/** Same order as the home page: games, videos, wallpapers. */
const ORDERED_CATEGORY_SLUGS: CategorySlug[] = [
  CATEGORY_SLUG.Game,
  CATEGORY_SLUG.Video,
  CATEGORY_SLUG.Wallpaper
]

const catalogStore = useCatalogStore()
const localeStore = useLocaleStore()
const { popularTitle } = storeToRefs(catalogStore)
const { contentItems, isLoading, errorMessage } = useContentList('popular')
const {
  selectedWallpaperFormat,
  selectWallpaperFormat,
  keepSelectedWallpaperFormat,
  wallpaperFormatLabels
} = useWallpaperFormatQuery()

/**
 * The popular items grouped by category, like the home page; empty categories are left out. The
 * wallpaper section shows only the selected type (mobile by default).
 */
const popularSections = computed<PopularSection[]>(() => {
  const sortedItemIds = new Set<string>()
  const sections = ORDERED_CATEGORY_SLUGS.map<PopularSection>((categorySlug) => {
    const categoryItems = contentItems.value.filter(
      (contentItem) => contentItem.category.toLowerCase() === categorySlug.toLowerCase()
    )
    categoryItems.forEach(({ id }) => sortedItemIds.add(id))
    const isWallpaperSection = categorySlug === CATEGORY_SLUG.Wallpaper
    const isShowingDesktop = selectedWallpaperFormat.value === WALLPAPER_FORMAT.Desktop
    return {
      key: categorySlug,
      title: catalogStore.resolveCategoryTitle(categorySlug),
      contentItems: isWallpaperSection ? keepSelectedWallpaperFormat(categoryItems) : categoryItems,
      categoryItemCount: categoryItems.length,
      isWallpaperSection,
      viewMoreLocation: {
        name: 'category',
        params: { categorySlug },
        query: isWallpaperSection && isShowingDesktop ? { format: WALLPAPER_FORMAT.Desktop } : {}
      }
    }
  })
  const unsortedItems = contentItems.value.filter(
    (contentItem) => !sortedItemIds.has(contentItem.id)
  )
  if (unsortedItems.length > 0) {
    sections.push({
      key: 'other',
      title: popularTitle.value,
      contentItems: unsortedItems,
      categoryItemCount: unsortedItems.length,
      isWallpaperSection: false,
      viewMoreLocation: null
    })
  }
  return sections.filter((section) => section.categoryItemCount > 0)
})
/** Placeholders (or the error) while the list is still on its way. */
const isShowingLoadingSection = computed(
  () => popularSections.value.length === 0 && (isLoading.value || errorMessage.value !== null)
)

usePageTitle(popularTitle)
usePageLoading(isLoading)
</script>

<template>
  <div class="popular-view">
    <h1 class="popular-view__title">{{ popularTitle }}</h1>
    <!-- No heading yet: which sections show is only known once the list loads. -->
    <ContentGrid
      v-if="isShowingLoadingSection"
      :content-items="[]"
      :is-loading="isLoading"
      :error-message="errorMessage"
      layout="row"
    />
    <ContentSection
      v-for="popularSection in popularSections"
      :key="popularSection.key"
      :title="popularSection.title"
      :content-items="popularSection.contentItems"
      :view-more-location="popularSection.viewMoreLocation"
      layout="row"
    >
      <template v-if="popularSection.isWallpaperSection" #toolbar>
        <WallpaperFormatButtons
          :selected-format="selectedWallpaperFormat"
          :mobile-label="wallpaperFormatLabels[WALLPAPER_FORMAT.Mobile]"
          :desktop-label="wallpaperFormatLabels[WALLPAPER_FORMAT.Desktop]"
          :label="localeStore.t('wallpaper_type', 'Wallpaper type')"
          @format-selected="selectWallpaperFormat"
        />
      </template>
    </ContentSection>
  </div>
</template>

<style scoped>
.popular-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.popular-view__title {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-black);
}
</style>
