<script setup lang="ts">
import { useMediaQuery, useScrollLock } from '@vueuse/core'
import { storeToRefs } from 'pinia'
import { defineAsyncComponent, shallowRef, watch } from 'vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import AppHeader from '@/components/layout/AppHeader.vue'
// Static, not lazy: it shows on the very first load, so its code must already be there.
import AppPageLoadingOverlay from '@/components/layout/AppPageLoadingOverlay.vue'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import { useContentDetailRoute } from '@/composables/useContentDetailRoute'
import { usePageLoadingStore } from '@/stores/page-loading.store'

const AppNavDrawer = defineAsyncComponent(() => import('@/components/layout/AppNavDrawer.vue'))
const ContentSearchDialog = defineAsyncComponent(
  () => import('@/components/content/ContentSearchDialog.vue')
)
const ContentDetailDialog = defineAsyncComponent(
  () => import('@/components/content/ContentDetailDialog.vue')
)

const { isPageLoading } = storeToRefs(usePageLoadingStore())
const { openContentId, closeContentDetail } = useContentDetailRoute()
const isDesktop = useMediaQuery('(min-width: 1024px)')
// The page can't scroll while the loading ring shows. Locks <html>, not <body>: dialogs lock <body>,
// so closing one can't unlock the page while it is still loading.
const isPageScrollLocked = useScrollLock(window)

const isNavigationDrawerOpen = shallowRef(false)
const isSearchDialogOpen = shallowRef(false)

watch(isPageLoading, (isNowLoading) => (isPageScrollLocked.value = isNowLoading), {
  immediate: true
})

watch(isDesktop, (isNowDesktop) => {
  if (isNowDesktop) {
    isNavigationDrawerOpen.value = false
    isSearchDialogOpen.value = false
  }
})
</script>

<template>
  <div class="default-layout">
    <AppHeader
      :is-desktop="isDesktop"
      @open-navigation="isNavigationDrawerOpen = true"
      @open-search="isSearchDialogOpen = true"
    />

    <div class="default-layout__body">
      <AppSidebar v-if="isDesktop" />
      <main class="default-layout__main" :aria-busy="isPageLoading">
        <!-- inert: the old page under the ring can't be reached with Tab while the new one loads. -->
        <div class="default-layout__page" :inert="isPageLoading">
          <RouterView />
        </div>
        <!-- Mobile shows the copyright only on the Privacy page, as a bar inside the page. -->
        <AppFooter v-if="isDesktop" />
        <AppPageLoadingOverlay v-if="isPageLoading" />
      </main>
    </div>

    <AppNavDrawer v-if="isNavigationDrawerOpen" @close="isNavigationDrawerOpen = false" />
    <ContentSearchDialog v-if="isSearchDialogOpen" @close="isSearchDialogOpen = false" />
    <ContentDetailDialog
      v-if="openContentId"
      :key="openContentId"
      :content-id="openContentId"
      @close="closeContentDetail"
    />
  </div>
</template>

<style scoped>
.default-layout {
  min-height: 100dvh;
}

.default-layout__body {
  display: flex;
  align-items: flex-start;
}

.default-layout__main {
  /* relative: the loading ring's overlay covers exactly this area. */
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  flex: 1;
  min-width: 0;
  max-width: var(--size-content-max-width);
  /* At least the visible height, so the overlay fills the screen even before the page has content
     and the footer sits at the bottom of the screen on short pages. */
  min-height: calc(100dvh - var(--size-header-height));
  margin: 0 auto;
  padding: var(--space-4);
}

/* Takes the spare height, pushing the footer down to the bottom of the screen. */
.default-layout__page {
  flex: 1;
}

@media (min-width: 768px) {
  .default-layout__main {
    padding: var(--space-6);
  }
}

@media (min-width: 1024px) {
  .default-layout__main {
    /* No bottom padding: the copyright footer ends the page flush with the bottom edge. */
    padding: var(--space-8) var(--space-8) 0;
  }
}
</style>
