<script setup lang="ts">
import { onKeyStroke, useFullscreen, useMediaQuery, useScrollLock } from '@vueuse/core'
import { computed, shallowRef, useTemplateRef } from 'vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { useLocaleStore } from '@/stores/locale.store'

interface Props {
  /** The game's page (its index.html), or null when there's nothing to play. */
  gameUrl: string | null
  title: string
  /** Shown with the "can't be played" message when there's no game page. */
  posterUrl: string
}

const { gameUrl, title, posterUrl } = defineProps<Props>()

const localeStore = useLocaleStore()
const gameFrame = useTemplateRef<HTMLIFrameElement>('gameFrame')
const { isSupported: isFullscreenSupported, enter: enterBrowserFullscreen } =
  useFullscreen(gameFrame)
/**
 * Phones held either way up, touch screens, and a browser's phone preview: full screen means the
 * game covering the phone's own screen, in its shape. The browser's full-screen mode would take
 * the whole monitor in a phone preview, and iPhone Safari doesn't support it at all.
 */
const isMobileScreen = useMediaQuery('(max-width: 767px), (max-height: 500px), (pointer: coarse)')
/**
 * Some games switch the browser to full screen on their own at the first tap on a phone. On mobile
 * screens they aren't allowed to, so full screen is always the phone-sized one from our button and
 * a rotation doesn't throw the game out of full screen.
 */
const gameFramePermissions = computed(() =>
  isMobileScreen.value
    ? 'autoplay; gamepad; accelerometer; gyroscope'
    : 'autoplay; fullscreen; gamepad; accelerometer; gyroscope'
)
const isPageScrollLocked = useScrollLock(document.body)

const isCoveringScreen = shallowRef(false)

function enterFullscreen(): void {
  if (isMobileScreen.value || !isFullscreenSupported.value) {
    isCoveringScreen.value = true
    isPageScrollLocked.value = true
    return
  }
  void enterBrowserFullscreen()
}

function exitCoveringScreen(): void {
  isCoveringScreen.value = false
  isPageScrollLocked.value = false
}

onKeyStroke('Escape', () => {
  if (isCoveringScreen.value) exitCoveringScreen()
})
</script>

<template>
  <div class="game-player">
    <!--
      The sandbox lets the game run (scripts, its own storage, pointer lock, full screen) but stops it
      opening new tabs or navigating the site away.
    -->
    <!-- The stage always wraps the frame: moving an iframe elsewhere would restart the game. -->
    <div
      v-if="gameUrl"
      class="game-player__stage"
      :class="{ 'game-player__stage--covering-screen': isCoveringScreen }"
    >
      <iframe
        ref="gameFrame"
        class="game-player__screen game-player__frame"
        :src="gameUrl"
        :title="title"
        sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms"
        :allow="gameFramePermissions"
        :allowfullscreen="!isMobileScreen"
        referrerpolicy="strict-origin-when-cross-origin"
      />
      <button
        v-if="isCoveringScreen"
        type="button"
        class="game-player__exit"
        :aria-label="localeStore.t('exit_full_screen', 'Exit full screen')"
        @click="exitCoveringScreen"
      >
        <BaseIcon name="close" />
      </button>
    </div>
    <div v-else class="game-player__screen game-player__unavailable">
      <img class="game-player__poster" :src="posterUrl" :alt="title" />
      <p role="status">
        {{ localeStore.t('game_unavailable', "This game can't be played right now.") }}
      </p>
    </div>

    <!-- Below the game rather than on it, so it never covers the game's own buttons. -->
    <button v-if="gameUrl" type="button" class="game-player__fullscreen" @click="enterFullscreen">
      <BaseIcon name="fullscreen" />
      {{ localeStore.t('full_screen', 'Full screen') }}
    </button>
  </div>
</template>

<style scoped>
.game-player {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

/* As big as the page allows: full width, 16:9, never taller than most of the screen. */
.game-player__screen {
  width: 100%;
  max-height: var(--size-game-frame-max-height);
  aspect-ratio: 16 / 9;
  border-radius: var(--radius-lg);
}

.game-player__frame {
  display: block;
  border: 0;
  background: var(--color-text);

  /* The browser stretches it over the whole screen; square corners fill it edge to edge. */
  &:fullscreen {
    border-radius: 0;
  }
}

.game-player__stage {
  position: relative;
}

/* Mobile full screen: the game fills the phone's screen, in the phone's shape. */
.game-player__stage--covering-screen {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  background: var(--color-text);

  & .game-player__screen {
    width: 100%;
    height: 100%;
    min-height: 0;
    max-height: none;
    aspect-ratio: auto;
    border-radius: 0;
  }
}

.game-player__exit {
  position: absolute;
  inset-block-start: var(--space-3);
  inset-inline-end: var(--space-3);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--size-control-sm);
  height: var(--size-control-sm);
  padding: 0;
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--color-overlay);
  color: var(--color-primary-contrast);
}

.game-player__unavailable {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
  background: var(--color-surface-muted);
  color: var(--color-text-muted);
  text-align: center;
}

.game-player__poster {
  width: var(--size-app-icon-lg);
  height: var(--size-app-icon-lg);
  border-radius: var(--radius-xl);
  object-fit: cover;
  box-shadow: var(--shadow-md);
}

.game-player__fullscreen {
  display: inline-flex;
  align-self: flex-end;
  align-items: center;
  gap: var(--space-2);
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

/* Phones: a 16:9 strip would be tiny, so the game takes most of the screen's height instead. */
@media (max-width: 767px) {
  .game-player__screen {
    min-height: var(--size-game-frame-min-height-phone);
    max-height: none;
    aspect-ratio: auto;
  }
}
</style>
