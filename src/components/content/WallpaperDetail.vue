<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { useContentFileDownload } from '@/composables/useContentFileDownload'
import { useLocaleStore } from '@/stores/locale.store'
import { getWallpaperFormat } from '@/utils/wallpaper-format'
import type { ContentDetail } from '@/types/content'

interface Props {
  wallpaper: ContentDetail
}

const { wallpaper } = defineProps<Props>()

const localeStore = useLocaleStore()
const downloadLink = useTemplateRef<HTMLAnchorElement>('downloadLink')
const { isDownloading, hasDownloadFailed, savedFileUrl, savedFileName, downloadContentFile } =
  useContentFileDownload(
    () => ({
      id: wallpaper.id,
      title: wallpaper.title,
      kind: 'wallpaper',
      fileUrl: wallpaper.wallpaperImageUrl,
      fallbackFileUrl: wallpaper.iconUrl
    }),
    downloadLink
  )

const wallpaperImageUrl = computed(() => wallpaper.wallpaperImageUrl ?? wallpaper.iconUrl)
const wallpaperFormat = computed(() => getWallpaperFormat(wallpaper.id))
const downloadLabel = computed(() =>
  isDownloading.value
    ? localeStore.t('downloading', 'Downloading…')
    : localeStore.t('download', 'Download')
)
</script>

<template>
  <article class="wallpaper-detail">
    <div class="wallpaper-detail__preview" :class="`wallpaper-detail__preview--${wallpaperFormat}`">
      <img class="wallpaper-detail__image" :src="wallpaperImageUrl" :alt="wallpaper.title" />
    </div>

    <div class="wallpaper-detail__actions">
      <BaseButton
        size="lg"
        class="wallpaper-detail__download"
        :is-loading="isDownloading"
        @click="downloadContentFile"
      >
        <BaseIcon v-if="!isDownloading" name="download" />
        {{ downloadLabel }}
      </BaseButton>

      <p v-if="hasDownloadFailed" class="wallpaper-detail__error" role="alert">
        {{
          localeStore.t(
            'wallpaper_download_failed_retry',
            "The wallpaper couldn't be saved right now. Please try again later."
          )
        }}
      </p>
    </div>

    <!-- Clicked by useContentFileDownload once the file has been fetched; never shown. -->
    <a
      ref="downloadLink"
      :href="savedFileUrl ?? wallpaperImageUrl"
      :download="savedFileName"
      hidden
      aria-hidden="true"
      tabindex="-1"
      >{{ savedFileName }}</a
    >
  </article>
</template>

<style scoped>
.wallpaper-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  /* When the dialog is taller than the wallpaper (a wide one on a phone), it sits in the middle. */
  margin-block: auto;
}

/*
 * The wallpaper in its screen's ratio: tall 9:16 for mobile, wide 16:9 for desktop, as tall as the
 * screen allows with the Download button still in view. The dialog fits its width around it; on a
 * narrow screen it shrinks to the screen's width instead, keeping its shape. The image fills the
 * frame and is cropped at the edges when its own shape differs.
 */
.wallpaper-detail__preview {
  align-self: center;
  width: calc(var(--size-wallpaper-preview-max-height) * var(--wallpaper-aspect-ratio));
  max-width: 100%;
  aspect-ratio: var(--wallpaper-aspect-ratio);
  overflow: hidden;
  border-radius: var(--radius-xl);
  background: var(--color-surface-muted);
  box-shadow: var(--shadow-md);
}

.wallpaper-detail__preview--mobile {
  --wallpaper-aspect-ratio: 9 / 16;
}

.wallpaper-detail__preview--desktop {
  --wallpaper-aspect-ratio: 16 / 9;
}

.wallpaper-detail__image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.wallpaper-detail__actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding-inline: var(--space-5);
}

/* The same size as the game's Play Now button: its own width, centred. */
.wallpaper-detail__download {
  align-self: center;
}

/* Wraps to the wallpaper's width instead of widening the dialog. */
.wallpaper-detail__error {
  contain: inline-size;
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}

/* Phones: the wallpaper runs edge to edge, as tall as the nearly full-screen dialog allows. */
@media (max-width: 767px) {
  .wallpaper-detail__preview {
    width: calc(var(--size-wallpaper-preview-max-height-phone) * var(--wallpaper-aspect-ratio));
    border-radius: 0;
    box-shadow: none;
  }

  /* A wide desktop wallpaper keeps a gap at both sides of the screen instead. */
  .wallpaper-detail__preview--desktop {
    max-width: calc(100% - 2 * var(--space-5));
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-md);
  }
}

@media (min-width: 768px) {
  .wallpaper-detail__actions {
    padding-inline: 0;
  }
}
</style>
