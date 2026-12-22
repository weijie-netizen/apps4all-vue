<script setup lang="ts">
import { computed, shallowRef, useTemplateRef, watch } from 'vue'
import { useLocaleStore } from '@/stores/locale.store'
import { toYouTubeEmbedUrl } from '@/utils/video-embed'
import type { ContentDetail } from '@/types/content'

/** Width ÷ height. The site's videos are vertical reels (720×1280), so the player starts that shape. */
const DEFAULT_VIDEO_ASPECT_RATIO = 720 / 1280
const YOUTUBE_ASPECT_RATIO = 16 / 9

interface Props {
  video: ContentDetail
}

const { video } = defineProps<Props>()

const localeStore = useLocaleStore()
const videoPlayer = useTemplateRef<HTMLVideoElement>('videoPlayer')

/** The video's own shape (width ÷ height), read from the file once it starts loading. */
const videoAspectRatio = shallowRef(DEFAULT_VIDEO_ASPECT_RATIO)
/** True when the browser can't play the file (e.g. Firefox with some .mov files). */
const hasPlaybackFailed = shallowRef(false)
/** Set when the browser blocks playing with sound, so the video still starts (muted). */
const isMutedForAutoplay = shallowRef(false)

/** The video's file or link, else the API's download link. */
const videoUrl = computed(() => video.videoUrl ?? (video.downloadUrl || null))
/** YouTube links play in YouTube's own player, starting as soon as it loads. */
const youTubeEmbedUrl = computed(() => {
  const embedUrl = videoUrl.value ? toYouTubeEmbedUrl(videoUrl.value) : null
  if (!embedUrl) return null
  const autoplayEmbedUrl = new URL(embedUrl)
  autoplayEmbedUrl.searchParams.set('autoplay', '1')
  autoplayEmbedUrl.searchParams.set('playsinline', '1')
  return autoplayEmbedUrl.toString()
})
/** A file the built-in player can play. */
const videoFileUrl = computed(() => (youTubeEmbedUrl.value ? null : videoUrl.value))
const playerAspectRatio = computed(() =>
  youTubeEmbedUrl.value ? YOUTUBE_ASPECT_RATIO : videoAspectRatio.value
)
/** Wider than tall; on phones it keeps a gap at both sides instead of running edge to edge. */
const isHorizontalVideo = computed(() => playerAspectRatio.value > 1)
/** The player's shape; the CSS turns it into a width, which the dialog then fits around. */
const playerFrameStyle = computed(() => ({ '--video-aspect-ratio': playerAspectRatio.value }))

watch(videoUrl, () => {
  videoAspectRatio.value = DEFAULT_VIDEO_ASPECT_RATIO
  hasPlaybackFailed.value = false
  isMutedForAutoplay.value = false
})

// Starts the file as soon as the player is on screen. Browsers may refuse to play with sound when
// the dialog opened without a tap on this page; the video then starts muted instead.
watch(
  videoPlayer,
  async (videoElement) => {
    if (!videoElement) return
    try {
      await videoElement.play()
    } catch (error) {
      if (!(error instanceof DOMException) || error.name !== 'NotAllowedError') return
      isMutedForAutoplay.value = true
      videoElement.muted = true
      await videoElement.play().catch(() => undefined)
    }
  },
  { flush: 'post' }
)

function onVideoMetadataLoaded(metadataEvent: Event): void {
  const videoElement = metadataEvent.target
  if (!(videoElement instanceof HTMLVideoElement)) return
  if (videoElement.videoWidth > 0 && videoElement.videoHeight > 0) {
    videoAspectRatio.value = videoElement.videoWidth / videoElement.videoHeight
  }
}
</script>

<template>
  <article class="video-detail">
    <!-- The video plays right here in the dialog. -->
    <div
      class="video-detail__player"
      :class="{ 'video-detail__player--horizontal': isHorizontalVideo }"
      :style="playerFrameStyle"
    >
      <iframe
        v-if="youTubeEmbedUrl"
        class="video-detail__media"
        :src="youTubeEmbedUrl"
        :title="video.title"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowfullscreen
        referrerpolicy="strict-origin-when-cross-origin"
      />
      <video
        v-else-if="videoFileUrl"
        ref="videoPlayer"
        class="video-detail__media"
        :src="videoFileUrl"
        :poster="video.iconUrl || undefined"
        :muted="isMutedForAutoplay"
        controls
        playsinline
        preload="auto"
        @loadedmetadata="onVideoMetadataLoaded"
        @error="hasPlaybackFailed = true"
      />
      <!-- No file or link from the API: the picture stands in for the player. -->
      <img v-else class="video-detail__media" :src="video.iconUrl" :alt="video.title" />
    </div>

    <p v-if="!videoUrl" class="video-detail__error" role="status">
      {{ localeStore.t('video_unplayable', "This video can't be played right now.") }}
    </p>
    <p v-else-if="hasPlaybackFailed" class="video-detail__error" role="alert">
      {{
        localeStore.t(
          'video_playback_failed',
          "This video can't play in this browser. Try Chrome, Edge or Safari."
        )
      }}
    </p>
  </article>
</template>

<style scoped>
.video-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  /*
   * On phones and tablets the dialog is taller than a wide video, which sits in its vertical
   * centre. Auto margins fall back to the top if it's ever taller, so nothing gets cut off.
   */
  margin-block: auto;
}

/*
 * The player takes the video's own shape (--video-aspect-ratio, read from the file) at nearly the
 * screen's height, and the dialog fits its width around it. A wide video shrinks to the screen's
 * width instead, keeping its shape.
 */
.video-detail__player {
  align-self: center;
  width: calc(var(--size-video-player-max-height) * var(--video-aspect-ratio));
  max-width: 100%;
  aspect-ratio: var(--video-aspect-ratio);
  overflow: hidden;
  border-radius: var(--radius-xl);
  background: var(--color-text);
  box-shadow: var(--shadow-md);
}

.video-detail__media {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  object-fit: contain;
}

/* Wraps to the player's width instead of widening the dialog. */
.video-detail__error {
  contain: inline-size;
  padding-inline: var(--space-5);
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}

/* Phones: the player runs edge to edge and as tall as the nearly full-screen dialog allows. */
@media (max-width: 767px) {
  .video-detail__player {
    width: calc(var(--size-video-player-max-height-phone) * var(--video-aspect-ratio));
    border-radius: 0;
    box-shadow: none;
  }

  /* A horizontal video keeps a gap at both sides of the screen instead. */
  .video-detail__player--horizontal {
    max-width: calc(100% - 2 * var(--space-5));
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-md);
  }
}

@media (min-width: 768px) {
  .video-detail__error {
    padding-inline: 0;
  }
}
</style>
