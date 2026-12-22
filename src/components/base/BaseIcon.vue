<script setup lang="ts">
import { computed } from 'vue'

export type IconName =
  | 'home'
  | 'grid'
  | 'star'
  | 'search'
  | 'bell'
  | 'menu'
  | 'close'
  | 'globe'
  | 'arrow-forward'
  | 'arrow-back'
  | 'chevron-down'
  | 'download'
  | 'play'
  | 'logout'
  | 'shield'
  | 'gamepad'
  | 'image'
  | 'video'
  | 'history'
  | 'smartphone'
  | 'monitor'
  | 'fullscreen'

interface Props {
  name: IconName
  /** Accessible label; leave empty for decorative icons next to visible text. */
  label?: string
}

const { name, label = '' } = defineProps<Props>()

/** 24×24 outline paths (stroke = currentColor). */
const ICON_PATHS: Record<IconName, string[]> = {
  home: ['M3 10.5 12 3l9 7.5', 'M5 9.5V20h5v-6h4v6h5V9.5'],
  grid: ['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z'],
  star: ['m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z'],
  search: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z', 'm20 20-4-4'],
  bell: ['M6 16V11a6 6 0 1 1 12 0v5l2 2H4z', 'M10 21h4'],
  menu: ['M4 6h16', 'M4 12h16', 'M4 18h10'],
  close: ['M6 6l12 12', 'M18 6 6 18'],
  globe: [
    'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
    'M3 12h18',
    'M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z'
  ],
  'arrow-forward': ['M5 12h14', 'm13 6 6 6-6 6'],
  'arrow-back': ['M19 12H5', 'm11 6-6 6 6 6'],
  'chevron-down': ['m6 9 6 6 6-6'],
  download: ['M12 4v11', 'm7 10 5 5 5-5', 'M5 20h14'],
  play: ['M8 5v14l11-7z'],
  logout: ['M15 4h4v16h-4', 'M10 8l-4 4 4 4', 'M6 12h10'],
  shield: ['M12 3 5 6v6c0 4.4 3 7.7 7 9 4-1.3 7-4.6 7-9V6z'],
  gamepad: [
    'M7 8h10a4 4 0 0 1 4 4v1a4 4 0 0 1-7 2.6h-4A4 4 0 0 1 3 13v-1a4 4 0 0 1 4-4z',
    'M8 11v3',
    'M6.5 12.5h3',
    'M15.5 12h.01',
    'M17.5 14h.01'
  ],
  image: ['M4 5h16v14H4z', 'm4 16 5-5 4 4 2-2 5 5', 'M15.5 9.5h.01'],
  video: ['M3 7h12v10H3z', 'm15 10.5 6-3.5v10l-6-3.5'],
  history: ['M3 12a9 9 0 1 0 3-6.7', 'M3 4v4h4', 'M12 8v4l3 2'],
  smartphone: [
    'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z',
    'M11 18h2'
  ],
  monitor: ['M3 4h18v12H3z', 'M8 20h8', 'M12 16v4'],
  fullscreen: ['M4 9V4h5', 'M15 4h5v5', 'M20 15v5h-5', 'M9 20H4v-5']
}

const DIRECTIONAL_ICONS: IconName[] = ['arrow-forward', 'arrow-back', 'logout']

const iconPaths = computed(() => ICON_PATHS[name])
const isDecorative = computed(() => label === '')
const isDirectional = computed(() => DIRECTIONAL_ICONS.includes(name))
</script>

<template>
  <svg
    class="base-icon"
    :class="{ 'base-icon--directional': isDirectional }"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    :role="isDecorative ? undefined : 'img'"
    :aria-hidden="isDecorative ? 'true' : undefined"
    :aria-label="isDecorative ? undefined : label"
  >
    <path v-for="iconPath in iconPaths" :key="iconPath" :d="iconPath" />
  </svg>
</template>

<style scoped>
.base-icon {
  display: block;
  flex-shrink: 0;
  width: var(--size-icon);
  height: var(--size-icon);
}

/* Directional icons point the other way in right-to-left layouts. */
:dir(rtl) .base-icon--directional {
  transform: scaleX(-1);
}
</style>
