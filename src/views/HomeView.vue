<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import ContentSection from '@/components/content/ContentSection.vue'
import HeroBanner from '@/components/content/HeroBanner.vue'
import WallpaperFormatButtons from '@/components/content/WallpaperFormatButtons.vue'
import { usePageLoading } from '@/composables/usePageLoading'
import { usePageTitle } from '@/composables/usePageTitle'
import { useWallpaperFormatQuery } from '@/composables/useWallpaperFormatQuery'
import { useCatalogStore } from '@/stores/catalog.store'
import { useLocaleStore } from '@/stores/locale.store'
import { CATEGORY_SLUG, WALLPAPER_FORMAT } from '@/types/content'
import type { RouteLocationRaw } from 'vue-router'

const catalogStore = useCatalogStore()
const localeStore = useLocaleStore()
const {
  homeGames,
  homeVideos,
  homeWallpapers,
  isLoadingHomeSections,
  isLoadingMediaHotPicks,
  gamesErrorMessage,
  videosErrorMessage,
  wallpapersErrorMessage
} = storeToRefs(catalogStore)
const {
  selectedWallpaperFormat,
  selectWallpaperFormat,
  keepSelectedWallpaperFormat,
  wallpaperFormatLabels
} = useWallpaperFormatQuery()

/** The wallpaper section shows this many of the selected type (mobile by default). */
const HOME_WALLPAPER_COUNT = 6
const shownHomeWallpapers = computed(() =>
  keepSelectedWallpaperFormat(homeWallpapers.value).slice(0, HOME_WALLPAPER_COUNT)
)

// Each language puts "Latest" in its own place: "Latest Games", "Permainan Terkini".
const gamesSectionTitle = computed(() =>
  localeStore.t('latest_section_title', 'Latest {category}', {
    category: catalogStore.resolveCategoryTitle(CATEGORY_SLUG.Game)
  })
)
const videosSectionTitle = computed(() =>
  localeStore.t('latest_section_title', 'Latest {category}', {
    category: catalogStore.resolveCategoryTitle(CATEGORY_SLUG.Video)
  })
)
const wallpapersSectionTitle = computed(() =>
  localeStore.t('latest_section_title', 'Latest {category}', {
    category: catalogStore.resolveCategoryTitle(CATEGORY_SLUG.Wallpaper)
  })
)
// "View more" links: the same fixed category pages as the sidebar.
const gamesLocation: RouteLocationRaw = {
  name: 'category',
  params: { categorySlug: CATEGORY_SLUG.Game }
}
const videosLocation: RouteLocationRaw = {
  name: 'category',
  params: { categorySlug: CATEGORY_SLUG.Video }
}
/** "View more" opens the Wallpapers page on the same type as the section shows. */
const wallpapersLocation = computed<RouteLocationRaw>(() => ({
  name: 'category',
  params: { categorySlug: CATEGORY_SLUG.Wallpaper },
  query:
    selectedWallpaperFormat.value === WALLPAPER_FORMAT.Desktop
      ? { format: WALLPAPER_FORMAT.Desktop }
      : {}
}))

usePageTitle(() => localeStore.t('home', 'Home'))
usePageLoading(() => isLoadingHomeSections.value || isLoadingMediaHotPicks.value)

// Fresh sections every time the home page opens; the loading ring covers them until they arrive.
void catalogStore.fetchHomeSections()
void catalogStore.fetchMediaHotPicks()
</script>

<template>
  <div class="home-view">
    <HeroBanner />
    <ContentSection
      :title="gamesSectionTitle"
      :content-items="homeGames"
      :view-more-location="gamesLocation"
      :is-loading="isLoadingHomeSections"
      :error-message="gamesErrorMessage"
      layout="row"
    />
    <ContentSection
      :title="videosSectionTitle"
      :content-items="homeVideos"
      :view-more-location="videosLocation"
      :is-loading="isLoadingMediaHotPicks"
      :error-message="videosErrorMessage"
      layout="row"
    />
    <ContentSection
      :title="wallpapersSectionTitle"
      :content-items="shownHomeWallpapers"
      :view-more-location="wallpapersLocation"
      :is-loading="isLoadingMediaHotPicks"
      :error-message="wallpapersErrorMessage"
      layout="row"
    >
      <template #toolbar>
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
.home-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
}
</style>
