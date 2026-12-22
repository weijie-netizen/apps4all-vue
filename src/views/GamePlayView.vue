<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseIcon from '@/components/base/BaseIcon.vue'
import BaseSkeleton from '@/components/base/BaseSkeleton.vue'
import GamePlayer from '@/components/content/GamePlayer.vue'
import { useContentDetail } from '@/composables/useContentDetail'
import { usePageLoading } from '@/composables/usePageLoading'
import { usePageTitle } from '@/composables/usePageTitle'
import { useLocaleStore } from '@/stores/locale.store'
import { GAME_RETURN_QUERY_KEY } from '@/utils/content-detail-query'

interface Props {
  contentId: string
}

const { contentId } = defineProps<Props>()

const route = useRoute()
const router = useRouter()
const localeStore = useLocaleStore()
const { contentDetail, isLoading, errorMessage } = useContentDetail(() => contentId)

const pageTitle = computed(() => contentDetail.value?.title ?? localeStore.t('loading', 'Loading…'))
/** The game's page (its index.html); the API sends it as the download link. */
const gameUrl = computed(() =>
  contentDetail.value?.isGame && contentDetail.value.downloadUrl !== ''
    ? contentDetail.value.downloadUrl
    : null
)

usePageTitle(pageTitle)
usePageLoading(isLoading)

/**
 * The page (and preview dialog) the game was opened from, which the Play Now link puts in the
 * address. Only a page of this site counts: a path starting with a single `/` that matches a route.
 */
const returnPath = computed(() => {
  const returnQueryValue = route.query[GAME_RETURN_QUERY_KEY]
  if (typeof returnQueryValue !== 'string') return null
  if (!returnQueryValue.startsWith('/') || returnQueryValue.startsWith('//')) return null
  const returnRouteName = router.resolve(returnQueryValue).name
  const isKnownPage = returnRouteName !== 'not-found' && returnRouteName !== 'game-play'
  return isKnownPage ? returnQueryValue : null
})

/** Back to the page (and preview dialog) the game was opened from; home when opened directly. */
function onBack(): void {
  // Not router.back() or the referrer: the game's own page changes add steps to the tab's history,
  // and the browser doesn't always keep the referrer (full screen, rotation, reloads), so the page
  // to return to travels in the address instead.
  void router.push(returnPath.value ?? { name: 'home' })
}
</script>

<template>
  <article class="game-play-view">
    <header class="game-play-view__header">
      <button type="button" class="game-play-view__back" @click="onBack">
        <BaseIcon name="arrow-back" />
        {{ localeStore.t('back', 'Back') }}
      </button>
      <h1 class="game-play-view__title">{{ pageTitle }}</h1>
    </header>

    <BaseSkeleton
      v-if="isLoading && !contentDetail"
      class="game-play-view__loading"
      aria-busy="true"
    />
    <p v-else-if="errorMessage" class="game-play-view__error" role="alert">{{ errorMessage }}</p>
    <GamePlayer
      v-else-if="contentDetail"
      :game-url="gameUrl"
      :title="contentDetail.title"
      :poster-url="contentDetail.iconUrl"
    />
  </article>
</template>

<style scoped>
.game-play-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.game-play-view__header {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
}

.game-play-view__back {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-1);
  min-height: var(--size-control-sm);
  padding: var(--space-1) var(--space-4);
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--color-primary-soft);
  color: var(--color-primary-strong);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  transition:
    background-color var(--duration-fast) var(--easing-standard),
    color var(--duration-fast) var(--easing-standard);

  &:hover {
    background: var(--color-primary);
    color: var(--color-primary-contrast);
  }
}

.game-play-view__title {
  min-width: 0;
  overflow: hidden;
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.game-play-view__loading {
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 9;
  border-radius: var(--radius-lg);
}

.game-play-view__error {
  padding: var(--space-6) 0;
  color: var(--color-danger);
  text-align: center;
}
</style>
