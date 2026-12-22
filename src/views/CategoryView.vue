<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseSkeleton from '@/components/base/BaseSkeleton.vue'
import ContentSection from '@/components/content/ContentSection.vue'
import SubcategoryChips from '@/components/content/SubcategoryChips.vue'
import WallpaperFormatButtons from '@/components/content/WallpaperFormatButtons.vue'
import { useCategoryPage } from '@/composables/useCategoryPage'
import { usePageLoading } from '@/composables/usePageLoading'
import { usePageTitle } from '@/composables/usePageTitle'
import { useCatalogStore } from '@/stores/catalog.store'
import { useLocaleStore } from '@/stores/locale.store'
import { WALLPAPER_FORMAT_TITLES } from '@/utils/wallpaper-format'
import { WALLPAPER_FORMAT } from '@/types/content'
import type { WallpaperFormat } from '@/types/content'

interface Props {
  categorySlug: string
  subcategorySlug: string | null
  /** Wallpapers page: the only format to show, or null for both. */
  wallpaperFormat: WallpaperFormat | null
}

const { categorySlug, subcategorySlug, wallpaperFormat } = defineProps<Props>()

const route = useRoute()
const router = useRouter()
const localeStore = useLocaleStore()
const { popularTitle } = storeToRefs(useCatalogStore())
const {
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
} = useCategoryPage(
  () => categorySlug,
  () => subcategorySlug
)

const mobileWallpapersTitle = computed(() => {
  const { translationKey, fallbackTitle } = WALLPAPER_FORMAT_TITLES[WALLPAPER_FORMAT.Mobile]
  return localeStore.t(translationKey, fallbackTitle)
})
const desktopWallpapersTitle = computed(() => {
  const { translationKey, fallbackTitle } = WALLPAPER_FORMAT_TITLES[WALLPAPER_FORMAT.Desktop]
  return localeStore.t(translationKey, fallbackTitle)
})
/** Wallpapers open on Mobile Wallpapers; ?format=desktop (the Desktop button) shows desktop ones. */
const selectedWallpaperFormat = computed<WallpaperFormat>(
  () => wallpaperFormat ?? WALLPAPER_FORMAT.Mobile
)
const shownWallpapers = computed(() =>
  selectedWallpaperFormat.value === WALLPAPER_FORMAT.Desktop
    ? desktopWallpapers.value
    : mobileWallpapers.value
)

const selectedSubcategoryTitle = computed(
  () =>
    subcategoryChips.value.find((subcategoryChip) => subcategoryChip.slug === subcategorySlug)
      ?.title ?? ''
)
const hotPicksTitle = computed(
  () => selectedSubcategoryTitle.value || localeStore.t('hotpicks', 'Hot picks')
)
/**
 * Videos and Games list everything in one section, and Wallpapers the selected type in one section;
 * it's named after the selected subcategory chip, if any.
 */
const isSingleSectionCategory = computed(() => isVideoCategory.value || isGameCategory.value)
const allContentTitle = computed(() => {
  if (selectedSubcategoryTitle.value) return selectedSubcategoryTitle.value
  if (isGameCategory.value) return localeStore.t('title_all_games', 'All Games')
  if (isWallpaperCategory.value) return localeStore.t('all_wallpapers', 'All Wallpapers')
  return localeStore.t('all_videos', 'All Videos')
})
/** A short introduction under the Games, Videos and Wallpapers headings; others have none. */
const categoryDescription = computed(() => {
  if (isGameCategory.value) {
    return localeStore.t(
      'games_description',
      'Discover games worth playing, from casual favorites to exciting new challenges'
    )
  }
  if (isVideoCategory.value) {
    return localeStore.t(
      'videos_description',
      'Explore entertaining videos and discover something new to watch'
    )
  }
  if (isWallpaperCategory.value) {
    return localeStore.t(
      'wallpapers_description',
      'Find beautiful backgrounds to personalize your device and express your style'
    )
  }
  return ''
})
const hasSubcategories = computed(() => subcategoryChips.value.length > 0)
const isShowingPopular = computed(() => subcategorySlug === null && popularPicks.value.length > 0)

usePageTitle(categoryTitle)
// Switching category keeps this view and reloads its content, so the ring shows again each time.
usePageLoading(() => isLoadingOverview.value || isLoadingContents.value)

async function onSubcategorySelected(selectedSlug: string | null): Promise<void> {
  await router.replace({ query: { ...route.query, sub: selectedSlug ?? undefined } })
}

/** Mobile is the default, so it keeps the address clean; desktop adds ?format=desktop. */
async function onWallpaperFormatSelected(selectedFormat: WallpaperFormat): Promise<void> {
  const formatQuery = selectedFormat === WALLPAPER_FORMAT.Mobile ? undefined : selectedFormat
  await router.replace({ query: { ...route.query, format: formatQuery } })
}
</script>

<template>
  <div class="category-view">
    <header class="category-view__header">
      <h1 class="category-view__title">{{ categoryTitle }}</h1>
      <p v-if="categoryDescription" class="category-view__description">
        {{ categoryDescription }}
      </p>
    </header>

    <WallpaperFormatButtons
      v-if="isWallpaperCategory"
      :selected-format="selectedWallpaperFormat"
      :mobile-label="mobileWallpapersTitle"
      :desktop-label="desktopWallpapersTitle"
      :label="localeStore.t('wallpaper_type', 'Wallpaper type')"
      @format-selected="onWallpaperFormatSelected"
    />

    <div
      v-if="isLoadingOverview && !hasSubcategories"
      class="category-view__chips-loading"
      aria-hidden="true"
    >
      <BaseSkeleton />
    </div>
    <SubcategoryChips
      v-else-if="hasSubcategories"
      :subcategory-chips="subcategoryChips"
      :selected-subcategory-slug="subcategorySlug"
      :all-label="localeStore.t('all', 'All')"
      :label="localeStore.t('subcategories', 'Subcategories')"
      @subcategory-selected="onSubcategorySelected"
    />

    <!-- Wallpapers: mobile and desktop mixed, or only the type picked with the buttons. -->
    <ContentSection
      v-if="isWallpaperCategory"
      :title="allContentTitle"
      :content-items="shownWallpapers"
      :is-loading="isLoadingContents"
      :error-message="errorMessage"
    />
    <!-- Videos and Games: everything loaded, in one section. -->
    <ContentSection
      v-else-if="isSingleSectionCategory"
      :title="allContentTitle"
      :content-items="contentItems"
      :is-loading="isLoadingContents"
      :error-message="errorMessage"
    />
    <template v-else>
      <ContentSection
        :title="hotPicksTitle"
        :content-items="hotPicks"
        :is-loading="isLoadingContents"
        :error-message="errorMessage"
      />
      <ContentSection v-if="isShowingPopular" :title="popularTitle" :content-items="popularPicks" />
    </template>
  </div>
</template>

<style scoped>
.category-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.category-view__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.category-view__title {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-black);
  line-height: var(--line-height-tight);
  text-transform: capitalize;
}

.category-view__description {
  max-width: 150ch;
  color: var(--color-text-muted);
  font-size: var(--font-size-md);
}

.category-view__chips-loading {
  max-width: var(--size-search-max-width);
  height: var(--size-control-sm);
}
</style>
