<script setup lang="ts">
import { useImage } from '@vueuse/core'
import { computed } from 'vue'
import BaseDialog from '@/components/base/BaseDialog.vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import BaseSkeleton from '@/components/base/BaseSkeleton.vue'
import GameDetail from '@/components/content/GameDetail.vue'
import VideoDetail from '@/components/content/VideoDetail.vue'
import WallpaperDetail from '@/components/content/WallpaperDetail.vue'
import { useContentDetail } from '@/composables/useContentDetail'
import { useCatalogStore } from '@/stores/catalog.store'
import { useContentPreviewsStore } from '@/stores/content-previews.store'
import { useLocaleStore } from '@/stores/locale.store'

/** Download links shorter than this are placeholders, as on the old site. */
const MIN_DOWNLOAD_URL_LENGTH = 6

interface Props {
  contentId: string
}

const { contentId } = defineProps<Props>()

const emit = defineEmits<{
  close: []
}>()

const localeStore = useLocaleStore()
const catalogStore = useCatalogStore()
const contentPreviewsStore = useContentPreviewsStore()
const { contentDetail, isLoading, errorMessage } = useContentDetail(() => contentId)

/**
 * Videos and wallpapers fit the dialog around their own shape; everything else uses the large
 * dialog.
 */
const dialogSize = computed(() => {
  const dialogContent = contentDetail.value ?? contentPreviewsStore.findContentItem(contentId)
  return dialogContent?.isVideo || dialogContent?.isWallpaper ? 'fit' : 'lg'
})
const isGameContent = computed(
  () =>
    contentDetail.value?.isGame ?? contentPreviewsStore.findContentItem(contentId)?.isGame ?? false
)
/** The game preview's picture: its cover, or its icon when it has none. */
const gamePreviewImageUrl = computed(() => {
  if (!contentDetail.value?.isGame) return ''
  return contentDetail.value.coverImageUrl || contentDetail.value.iconUrl
})
// Loaded ahead, so the picture appears together with the rest of the preview instead of after it.
const { isLoading: isLoadingGamePreviewImage } = useImage(() => ({
  src: gamePreviewImageUrl.value
}))
/**
 * A game's preview waits for its details and its picture, then shows everything at once: the
 * picture, title, subcategory, description and buttons. A picture that fails to load doesn't hold
 * it up.
 */
const isWaitingForGamePreview = computed(
  () =>
    isGameContent.value &&
    errorMessage.value === null &&
    (contentDetail.value === null || isLoadingGamePreviewImage.value)
)

/**
 * Every dialog shows its title in the top bar beside the close button, with the subcategory right
 * under it. Taken from the tapped card straight away, so it doesn't wait for the details; a game's
 * waits for its whole preview.
 */
const dialogTitle = computed(() => {
  const loadingTitle = localeStore.t('loading', 'Loading…')
  if (isWaitingForGamePreview.value) return loadingTitle
  return (
    contentDetail.value?.title ??
    contentPreviewsStore.findContentItem(contentId)?.title ??
    loadingTitle
  )
})
/** The subcategory, shown under the title in the title bar (empty when there's none). */
const dialogSubtitle = computed(() => {
  if (isWaitingForGamePreview.value) return ''
  const subcategorySource =
    contentDetail.value ?? contentPreviewsStore.findContentItem(contentId) ?? null
  if (!subcategorySource) return ''
  if (!subcategorySource.subcategory) return ''
  return localeStore.translateSubcategory(
    subcategorySource.subcategory,
    subcategorySource.subcategoryTitles
  )
})
/** The category's name in the current language, from the locale files like everywhere else. */
const categoryTitle = computed(() =>
  contentDetail.value?.category
    ? catalogStore.resolveCategoryTitle(contentDetail.value.category)
    : ''
)
const hasDownloadLink = computed(
  () => (contentDetail.value?.downloadUrl.length ?? 0) >= MIN_DOWNLOAD_URL_LENGTH
)
const actionLabel = computed(() =>
  contentDetail.value?.isHtml5Game
    ? localeStore.t('play_now', 'Play Now')
    : localeStore.t('download', 'Download')
)
</script>

<template>
  <BaseDialog
    :title="dialogTitle"
    :subtitle="dialogSubtitle"
    :size="dialogSize"
    closes-only-with-button
    :close-label="localeStore.t('close', 'Close')"
    @close="emit('close')"
  >
    <div v-if="isWaitingForGamePreview" class="content-detail" aria-busy="true">
      <BaseSkeleton class="content-detail__cover-loading" />
      <BaseSkeleton />
      <BaseSkeleton />
      <BaseSkeleton class="content-detail__action-loading" />
    </div>

    <div v-else-if="isLoading && !contentDetail" class="content-detail" aria-busy="true">
      <div class="content-detail__hero">
        <BaseSkeleton shape="square" class="content-detail__icon" />
        <div class="content-detail__heading">
          <BaseSkeleton />
          <BaseSkeleton />
        </div>
      </div>
      <BaseSkeleton />
      <BaseSkeleton />
    </div>

    <p v-else-if="errorMessage" class="content-detail__error" role="alert">{{ errorMessage }}</p>

    <WallpaperDetail v-else-if="contentDetail?.isWallpaper" :wallpaper="contentDetail" />

    <VideoDetail v-else-if="contentDetail?.isVideo" :video="contentDetail" />

    <GameDetail v-else-if="contentDetail?.isGame" :game="contentDetail" />

    <article v-else-if="contentDetail" class="content-detail">
      <video
        v-if="contentDetail.videoUrl"
        class="content-detail__video"
        :src="contentDetail.videoUrl"
        controls
        autoplay
        playsinline
      />

      <div class="content-detail__hero">
        <img
          v-if="!contentDetail.videoUrl"
          class="content-detail__icon"
          :src="contentDetail.iconUrl"
          :alt="contentDetail.title"
        />
        <div class="content-detail__heading">
          <p v-if="contentDetail.rating" class="content-detail__rating">
            <BaseIcon name="star" class="content-detail__star" />
            {{ contentDetail.rating }}
          </p>
        </div>
      </div>

      <a
        v-if="hasDownloadLink"
        :href="contentDetail.downloadUrl"
        class="content-detail__action"
        target="_blank"
        rel="noopener"
      >
        <BaseIcon :name="contentDetail.isHtml5Game ? 'play' : 'download'" />
        {{ actionLabel }}
      </a>

      <dl class="content-detail__facts">
        <div class="content-detail__fact">
          <dt>{{ localeStore.t('category', 'Category') }}</dt>
          <dd>{{ categoryTitle }}</dd>
        </div>
        <div class="content-detail__fact">
          <dt>{{ localeStore.t('platform', 'Platform') }}</dt>
          <dd>{{ localeStore.t('mobile_computer', 'Mobile and Computer') }}</dd>
        </div>
      </dl>

      <p v-if="contentDetail.description" class="content-detail__description">
        {{ contentDetail.description }}
      </p>
    </article>
  </BaseDialog>
</template>

<style scoped>
.content-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.content-detail__cover-loading {
  width: 100%;
  height: var(--size-game-cover-max-height);
  border-radius: var(--radius-lg);
}

.content-detail__action-loading {
  height: var(--size-control-lg);
  border-radius: var(--radius-pill);
}

.content-detail__video {
  width: 100%;
  border-radius: var(--radius-lg);
  background: var(--color-text);
}

.content-detail__hero {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.content-detail__icon {
  flex-shrink: 0;
  width: var(--size-app-icon-lg);
  height: var(--size-app-icon-lg);
  border-radius: var(--radius-xl);
  object-fit: cover;
  box-shadow: var(--shadow-md);
}

.content-detail__heading {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.content-detail__rating {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: var(--color-text-muted);
}

.content-detail__star {
  width: var(--font-size-lg);
  height: var(--font-size-lg);
  color: var(--color-rating);
  fill: var(--color-rating);
}

.content-detail__action {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: var(--size-control-lg);
  padding: var(--space-3) var(--space-8);
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  color: var(--color-primary-contrast);
  font-weight: var(--font-weight-bold);
  text-decoration: none;
  box-shadow: var(--shadow-sm);

  &:hover {
    background: var(--color-primary-strong);
  }
}

.content-detail__facts {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-surface-muted);
}

.content-detail__fact {
  display: flex;
  gap: var(--space-3);
  font-size: var(--font-size-sm);

  & dt {
    min-width: 7rem;
    color: var(--color-text-muted);
    text-transform: capitalize;
  }

  & dd {
    margin: 0;
    font-weight: var(--font-weight-medium);
  }
}

.content-detail__description {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  white-space: pre-line;
}

.content-detail__error {
  padding: var(--space-6) 0;
  color: var(--color-danger);
  text-align: center;
}
</style>
