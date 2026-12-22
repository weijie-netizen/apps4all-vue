<script setup lang="ts">
import { useScrollLock } from '@vueuse/core'
import { onMounted, useId, useTemplateRef, watch } from 'vue'
import BaseIcon from '@/components/base/BaseIcon.vue'

interface Props {
  title: string
  /**
   * `center`: modal card (a bottom sheet on phones). `start`: side drawer on the inline-start edge.
   * `fullscreen`: covers the whole screen.
   */
  placement?: 'center' | 'start' | 'fullscreen'
  /**
   * Width of a `center` dialog from md up: `lg` for rich content such as image previews, `fit` to
   * wrap content with its own width, such as a video player.
   */
  size?: 'md' | 'lg' | 'fit'
  /** Hide the heading visually (it still labels the dialog for screen readers). */
  isTitleHidden?: boolean
  /** A smaller line under the title, in the title bar; hidden along with the title. */
  subtitle?: string
  /** Turn off for content that brings its own way out, such as a Cancel button. */
  hasCloseButton?: boolean
  /** Only the close button closes it: a backdrop tap or the Escape key does nothing. */
  closesOnlyWithButton?: boolean
  closeLabel?: string
}

const {
  title,
  placement = 'center',
  size = 'md',
  isTitleHidden = false,
  subtitle = '',
  hasCloseButton = true,
  closesOnlyWithButton = false,
  closeLabel = 'Close'
} = defineProps<Props>()

const isOpen = defineModel<boolean>('open', { default: true })

const emit = defineEmits<{
  close: []
}>()

defineSlots<{
  default(): unknown
  footer?(): unknown
}>()

const dialogElement = useTemplateRef<HTMLDialogElement>('dialogElement')
// The page behind an open dialog doesn't scroll; VueUse unlocks it again when the dialog goes away.
const isPageScrollLocked = useScrollLock(document.body)
const titleId = useId()

watch(isOpen, (shouldBeOpen) => {
  const dialog = dialogElement.value
  if (!dialog) return
  if (shouldBeOpen && !dialog.open) dialog.showModal()
  if (!shouldBeOpen && dialog.open) dialog.close()
  isPageScrollLocked.value = shouldBeOpen
})

function requestClose(): void {
  dialogElement.value?.close()
}

function onBackdropClick(): void {
  if (closesOnlyWithButton) return
  requestClose()
}

/** Escape fires `cancel` before closing; cancelling it keeps the dialog open. */
function onEscapeCancel(cancelEvent: Event): void {
  if (closesOnlyWithButton) cancelEvent.preventDefault()
}

function onNativeClose(): void {
  isOpen.value = false
  isPageScrollLocked.value = false
  emit('close')
}

onMounted(() => {
  if (!isOpen.value) return
  dialogElement.value?.showModal()
  isPageScrollLocked.value = true
})
</script>

<template>
  <dialog
    ref="dialogElement"
    class="base-dialog"
    :class="[`base-dialog--${placement}`, `base-dialog--${size}`]"
    :aria-labelledby="titleId"
    @close="onNativeClose"
    @cancel="onEscapeCancel"
    @click.self="onBackdropClick"
  >
    <div class="base-dialog__panel">
      <header v-if="!isTitleHidden || hasCloseButton" class="base-dialog__header">
        <div class="base-dialog__heading">
          <h2
            :id="titleId"
            class="base-dialog__title"
            :class="{ 'visually-hidden': isTitleHidden }"
          >
            {{ title }}
          </h2>
          <p v-if="subtitle && !isTitleHidden" class="base-dialog__subtitle">{{ subtitle }}</p>
        </div>
        <button
          v-if="hasCloseButton"
          type="button"
          class="base-dialog__close"
          :aria-label="closeLabel"
          @click="requestClose"
        >
          <BaseIcon name="close" />
        </button>
      </header>
      <h2 v-else :id="titleId" class="visually-hidden">{{ title }}</h2>
      <div class="base-dialog__body">
        <slot />
      </div>
      <footer v-if="$slots.footer" class="base-dialog__footer">
        <slot name="footer" />
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
.base-dialog {
  padding: 0;
  border: none;
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-lg);
  overflow: hidden;

  &::backdrop {
    background: var(--color-overlay);
  }
}

.base-dialog__panel {
  display: flex;
  flex-direction: column;
  max-height: inherit;
}

.base-dialog__header {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-4) var(--space-2) var(--space-5);
}

/* Title, with an optional smaller line under it (e.g. the content's subcategory). */
.base-dialog__heading {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.base-dialog__title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
}

.base-dialog__subtitle {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
}

.base-dialog__close {
  display: grid;
  place-items: center;
  width: var(--size-touch-target);
  height: var(--size-touch-target);
  margin-inline-start: auto;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--color-text-muted);

  &:hover {
    background: var(--color-surface-muted);
  }
}

.base-dialog__body {
  flex: 1;
  overflow-y: auto;
  /* Scrolling to the end of the dialog doesn't carry on into the page behind. */
  overscroll-behavior: contain;
  padding: 0 var(--space-5) var(--space-5);
}

.base-dialog__footer {
  display: flex;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-5) var(--space-5);
  border-top: 1px solid var(--color-border);
}

/* Centre: a bottom sheet on phones, a centred card from md up. */
.base-dialog--center {
  width: 100%;
  max-width: 100%;
  max-height: 90dvh;
  margin: auto 0 0;
  border-radius: var(--radius-xl) var(--radius-xl) 0 0;

  &[open] {
    animation: base-dialog-slide-up var(--duration-slow) var(--easing-standard);
  }
}

/*
 * Large dialogs (games, videos, wallpapers) on phones: almost the whole screen, with a small gap
 * at the top so the page behind still shows. The panel fills it so long content scrolls inside.
 */
.base-dialog--center.base-dialog--lg,
.base-dialog--center.base-dialog--fit {
  height: calc(100dvh - var(--size-dialog-top-gap) - env(safe-area-inset-top));
  max-height: none;

  & .base-dialog__panel {
    height: 100%;
  }
}

/*
 * On phones a fitted dialog's content (a video) runs edge to edge, as wide as the screen. The body
 * is a column, so content shorter than the dialog can centre itself with `margin-block: auto`.
 */
.base-dialog--center.base-dialog--fit .base-dialog__body {
  display: flex;
  flex-direction: column;
  padding-inline: 0;
}

@media (min-width: 768px) {
  .base-dialog--center {
    width: calc(100% - var(--space-8));
    max-width: var(--size-dialog-max-width);
    max-height: 85dvh;
    margin: auto;
    border-radius: var(--radius-xl);

    &[open] {
      animation-name: base-dialog-fade-in;
    }
  }

  /* From md up a large dialog is a centred card again, as tall as its content. */
  .base-dialog--center.base-dialog--lg {
    height: auto;
    max-width: var(--size-dialog-max-width-lg);
    max-height: 92dvh;

    & .base-dialog__panel {
      height: auto;
    }
  }

  /*
   * A fitted dialog is as wide as its content, between a minimum and the large width. The title bar
   * wraps to that width instead of stretching the dialog.
   */
  .base-dialog--center.base-dialog--fit {
    width: fit-content;
    height: auto;
    min-width: min(var(--size-dialog-min-width-fit), 100% - var(--space-8));
    max-width: min(var(--size-dialog-max-width-fit), 100% - var(--space-8));
    max-height: 92dvh;

    & .base-dialog__panel {
      height: auto;
    }

    & .base-dialog__header {
      contain: inline-size;
    }

    & .base-dialog__body {
      padding-inline: var(--space-5);
    }
  }
}

/*
 * Tablets: a fitted dialog keeps its full height, as on phones, so content shorter than the dialog
 * (a wide video) can centre itself in it instead of the dialog shrinking around it.
 */
@media (min-width: 768px) and (max-width: 1023px) {
  .base-dialog--center.base-dialog--fit {
    height: 92dvh;

    & .base-dialog__panel {
      height: 100%;
    }
  }
}

/* Start: full-height drawer on the inline-start edge. */
.base-dialog--start {
  width: min(var(--size-drawer-width), 85vw);
  max-width: none;
  height: 100dvh;
  max-height: none;
  margin: 0;
  margin-inline-end: auto;
  border-start-end-radius: var(--radius-xl);
  border-end-end-radius: var(--radius-xl);

  & .base-dialog__panel {
    height: 100%;
  }

  &[open] {
    animation: base-dialog-slide-in var(--duration-slow) var(--easing-standard);
  }
}

/* Fullscreen: covers the whole screen, clear of the phone's system bars. */
.base-dialog--fullscreen {
  width: 100%;
  max-width: 100%;
  height: 100dvh;
  max-height: none;
  margin: 0;

  & .base-dialog__panel {
    height: 100%;
    padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom)
      env(safe-area-inset-left);
  }

  & .base-dialog__body {
    padding: var(--space-3) var(--space-4) 0;
  }

  &[open] {
    animation: base-dialog-fade-in var(--duration-base) var(--easing-standard);
  }
}

@keyframes base-dialog-slide-up {
  from {
    transform: translateY(100%);
  }
}

@keyframes base-dialog-fade-in {
  from {
    opacity: 0;
    transform: scale(0.96);
  }
}

@keyframes base-dialog-slide-in {
  from {
    transform: translateX(-100%);
  }
}

:dir(rtl) .base-dialog--start[open] {
  animation-name: base-dialog-slide-in-rtl;
}

@keyframes base-dialog-slide-in-rtl {
  from {
    transform: translateX(100%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .base-dialog[open] {
    animation: none;
  }
}
</style>
