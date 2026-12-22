<script setup lang="ts">
import { computed } from 'vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { WALLPAPER_FORMAT } from '@/types/content'
import type { IconName } from '@/components/base/BaseIcon.vue'
import type { WallpaperFormat } from '@/types/content'

interface Props {
  /** The format being shown; one is always selected. */
  selectedFormat: WallpaperFormat
  mobileLabel: string
  desktopLabel: string
  label: string
}

const { selectedFormat, mobileLabel, desktopLabel, label } = defineProps<Props>()

const emit = defineEmits<{
  formatSelected: [wallpaperFormat: WallpaperFormat]
}>()

const FORMAT_ICONS: Record<WallpaperFormat, IconName> = {
  [WALLPAPER_FORMAT.Mobile]: 'smartphone',
  [WALLPAPER_FORMAT.Desktop]: 'monitor'
}

/** Both buttons share one font size, fitted to the longer label so neither wraps. */
const longestLabelLength = computed(() => Math.max(mobileLabel.length, desktopLabel.length))

/** Pressing the button that's already selected changes nothing. */
function onFormatClick(wallpaperFormat: WallpaperFormat): void {
  if (wallpaperFormat === selectedFormat) return
  emit('formatSelected', wallpaperFormat)
}
</script>

<template>
  <div
    class="wallpaper-format-buttons"
    role="group"
    :aria-label="label"
    :style="{ '--label-length': longestLabelLength }"
  >
    <button
      type="button"
      class="wallpaper-format-button"
      :aria-pressed="selectedFormat === WALLPAPER_FORMAT.Mobile"
      @click="onFormatClick(WALLPAPER_FORMAT.Mobile)"
    >
      <BaseIcon :name="FORMAT_ICONS[WALLPAPER_FORMAT.Mobile]" />
      <span class="wallpaper-format-button__label">{{ mobileLabel }}</span>
    </button>
    <button
      type="button"
      class="wallpaper-format-button"
      :aria-pressed="selectedFormat === WALLPAPER_FORMAT.Desktop"
      @click="onFormatClick(WALLPAPER_FORMAT.Desktop)"
    >
      <BaseIcon :name="FORMAT_ICONS[WALLPAPER_FORMAT.Desktop]" />
      <span class="wallpaper-format-button__label">{{ desktopLabel }}</span>
    </button>
  </div>
</template>

<style scoped>
/*
 * Phones: the two buttons share a row while both labels fit on one line at --font-size-xs or more;
 * otherwise (longer languages, narrow screens) each takes a full row. A button's narrowest width is
 * its label at that size plus padding, icon and gap. Roboto Bold averages 0.50em per character;
 * 0.52 errs on the wide side.
 */
.wallpaper-format-buttons {
  display: grid;
  grid-template-columns: repeat(
    auto-fit,
    minmax(
      min(
        100%,
        var(--label-length) * 0.52 * var(--font-size-xs) + 2 * var(--space-2) + var(--space-5) +
          var(--space-2)
      ),
      1fr
    )
  );
  gap: var(--space-3);
}

.wallpaper-format-button {
  container-type: inline-size;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: var(--size-control-lg);
  padding: var(--space-3) var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  color: var(--color-text);
  font-weight: var(--font-weight-bold);
  box-shadow: var(--shadow-sm);
  transition:
    background-color var(--duration-fast) var(--easing-standard),
    border-color var(--duration-fast) var(--easing-standard);

  &:hover {
    border-color: var(--color-primary);
    background: var(--color-primary-soft);
  }

  &[aria-pressed='true'] {
    border-color: var(--color-primary);
    background: var(--color-primary);
    color: var(--color-primary-contrast);
  }

  & :deep(.base-icon) {
    flex-shrink: 0;
    width: var(--space-5);
    height: var(--space-5);
  }
}

/* One line always: the label shrinks to the space the button has left after its icon. */
.wallpaper-format-button__label {
  font-size: min(
    var(--font-size-md),
    (100cqi - var(--space-5) - var(--space-2)) / (var(--label-length) * 0.52)
  );
  white-space: nowrap;
}

@media (min-width: 640px) {
  .wallpaper-format-buttons {
    display: flex;
  }

  /* Buttons size to their labels here, so the width-based fitting is switched off. */
  .wallpaper-format-button {
    container-type: normal;
    padding-inline: var(--space-8);
  }

  .wallpaper-format-button__label {
    font-size: var(--font-size-md);
  }
}
</style>
