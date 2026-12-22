<script setup lang="ts">
import { whenever } from '@vueuse/core'
import { storeToRefs } from 'pinia'
import { computed, defineAsyncComponent, shallowRef } from 'vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import BaseSkeleton from '@/components/base/BaseSkeleton.vue'
import LanguageSelect from '@/components/locale/LanguageSelect.vue'
import { useAuthStore } from '@/stores/auth.store'
import { useCatalogStore } from '@/stores/catalog.store'
import { useLocaleStore } from '@/stores/locale.store'
import { CATEGORY_SLUG } from '@/types/content'
import type { RouteLocationRaw } from 'vue-router'
import type { IconName } from '@/components/base/BaseIcon.vue'

const emit = defineEmits<{
  navigate: []
}>()

const UnsubscribeDialog = defineAsyncComponent(
  () => import('@/components/subscription/UnsubscribeDialog.vue')
)

const authStore = useAuthStore()
const catalogStore = useCatalogStore()
const localeStore = useLocaleStore()
const { isSubscribed, sessionStatus } = storeToRefs(authStore)
const { popularTitle } = storeToRefs(catalogStore)
const { isLoadingTranslations } = storeToRefs(localeStore)

const isUnsubscribeDialogOpen = shallowRef(false)
/** Stays true once set, so switching language later doesn't bring the placeholders back. */
const hasNavigationLoaded = shallowRef(false)

/** Placeholder rows shown while the menu loads, so every item appears at once. */
const NAVIGATION_SKELETON_KEYS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth']

interface NavigationLink {
  key: string
  label: string
  icon: IconName
  location: RouteLocationRaw
}

/** Home, Games, Videos, Wallpapers and Popular: a fixed menu, only for subscribers. */
const subscriberLinks = computed<NavigationLink[]>(() =>
  isSubscribed.value
    ? [
        {
          key: 'home',
          label: localeStore.t('home', 'Home'),
          icon: 'home',
          location: { name: 'home' }
        },
        {
          key: 'games',
          label: catalogStore.resolveCategoryTitle(CATEGORY_SLUG.Game),
          icon: 'gamepad',
          location: { name: 'category', params: { categorySlug: CATEGORY_SLUG.Game } }
        },
        {
          key: 'videos',
          label: catalogStore.resolveCategoryTitle(CATEGORY_SLUG.Video),
          icon: 'video',
          location: { name: 'category', params: { categorySlug: CATEGORY_SLUG.Video } }
        },
        {
          key: 'wallpapers',
          label: catalogStore.resolveCategoryTitle(CATEGORY_SLUG.Wallpaper),
          icon: 'image',
          location: { name: 'category', params: { categorySlug: CATEGORY_SLUG.Wallpaper } }
        },
        { key: 'popular', label: popularTitle.value, icon: 'star', location: { name: 'popular' } }
      ]
    : []
)

/** The Privacy Policy follows Popular, and is shown to everyone. */
const navigationLinks = computed<NavigationLink[]>(() => [
  ...subscriberLinks.value,
  {
    key: 'privacy',
    label: localeStore.t('privacy', 'Privacy Policy'),
    icon: 'shield',
    location: { name: 'privacy' }
  }
])

/** The session check and the first translations have both arrived. */
const isNavigationReady = computed(
  () => sessionStatus.value !== 'unknown' && !isLoadingTranslations.value
)

whenever(
  isNavigationReady,
  () => {
    hasNavigationLoaded.value = true
  },
  { immediate: true, once: true }
)
</script>

<template>
  <div class="app-navigation">
    <div v-if="!hasNavigationLoaded" class="app-navigation__loading" aria-busy="true">
      <BaseSkeleton shape="block" class="app-navigation__language-skeleton" />
      <ul class="app-navigation__list app-navigation__nav">
        <li
          v-for="skeletonKey in NAVIGATION_SKELETON_KEYS"
          :key="skeletonKey"
          class="app-navigation__skeleton"
        >
          <BaseSkeleton />
        </li>
      </ul>
      <BaseSkeleton shape="block" class="app-navigation__unsubscribe-skeleton" />
    </div>

    <LanguageSelect v-if="hasNavigationLoaded" />

    <nav
      v-if="hasNavigationLoaded"
      class="app-navigation__nav"
      :aria-label="localeStore.t('menu', 'Menu')"
    >
      <ul class="app-navigation__list">
        <li v-for="navigationLink in navigationLinks" :key="navigationLink.key">
          <RouterLink
            :to="navigationLink.location"
            class="app-navigation__link"
            exact-active-class="app-navigation__link--active"
            @click="emit('navigate')"
          >
            <BaseIcon :name="navigationLink.icon" />
            {{ navigationLink.label }}
          </RouterLink>
        </li>
      </ul>
    </nav>

    <button
      v-if="hasNavigationLoaded && isSubscribed"
      type="button"
      class="app-navigation__unsubscribe"
      @click="isUnsubscribeDialogOpen = true"
    >
      <BaseIcon name="logout" />
      {{ localeStore.t('unsubscribe', 'Unsubscribe') }}
    </button>

    <UnsubscribeDialog v-if="isUnsubscribeDialogOpen" @close="isUnsubscribeDialogOpen = false" />
  </div>
</template>

<style scoped>
.app-navigation {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  height: 100%;
}

.app-navigation__nav {
  flex: 1;
}

.app-navigation__list {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.app-navigation__loading {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  height: 100%;
}

.app-navigation__language-skeleton {
  height: var(--size-touch-target);
  border-radius: var(--radius-md);
}

.app-navigation__unsubscribe-skeleton {
  height: var(--size-touch-target);
  border-radius: var(--radius-pill);
}

.app-navigation__skeleton {
  display: flex;
  align-items: center;
  min-height: var(--size-touch-target);
  padding: var(--space-2) var(--space-3);
}

.app-navigation__link {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: var(--size-touch-target);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  color: var(--color-text);
  font-weight: var(--font-weight-medium);
  text-decoration: none;
  text-transform: capitalize;
  transition: background-color var(--duration-fast) var(--easing-standard);

  &:hover {
    background: var(--color-surface-muted);
  }
}

.app-navigation__link--active {
  background: var(--color-primary-soft);
  color: var(--color-primary-strong);

  &:hover {
    background: var(--color-primary-soft);
  }
}

.app-navigation__unsubscribe {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: var(--size-touch-target);
  border: 1px solid var(--color-danger);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-danger);
  font-weight: var(--font-weight-bold);

  &:hover {
    background: var(--color-surface-muted);
  }
}
</style>
