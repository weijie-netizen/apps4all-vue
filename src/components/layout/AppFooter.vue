<script setup lang="ts">
import { computed } from 'vue'
import { useLocaleStore } from '@/stores/locale.store'
import { APP_NAME } from '@/utils/brand'

interface Props {
  /** `text`: plain line in the bottom corner (desktop pages). `bar`: dark bar (Privacy page on mobile). */
  variant?: 'text' | 'bar'
}

const { variant = 'text' } = defineProps<Props>()

const COPYRIGHT_YEAR = new Date().getFullYear()

const localeStore = useLocaleStore()

const copyrightText = computed(
  () =>
    `© ${localeStore.t('copyright_label', 'Copyright')} ${COPYRIGHT_YEAR} ${APP_NAME}. ${localeStore.t('copyright_notice', 'All rights reserved.')}`
)
</script>

<template>
  <!-- Whoever places it decides on which screens it shows. -->
  <footer class="app-footer" :class="`app-footer--${variant}`">
    <span class="app-footer__text" :style="{ '--copyright-length': copyrightText.length }">
      {{ copyrightText }}
    </span>
  </footer>
</template>

<style scoped>
.app-footer {
  container-type: inline-size;
  display: flex;
  align-items: center;
}

/* Plain text in the bottom corner: right in left-to-right languages, left in Arabic. */
.app-footer--text {
  justify-content: flex-end;
  min-height: var(--size-footer-height);
  padding-block-end: env(safe-area-inset-bottom);
  color: var(--color-text-muted);
  --copyright-max-font-size: var(--font-size-sm);
}

.app-footer--bar {
  padding: var(--space-4);
  background: var(--color-footer-bar);
  color: var(--color-footer-bar-text);
  --copyright-max-font-size: var(--font-size-lg);
}

/*
 * Always one line: on narrow screens the font shrinks to fit the width, sized from the text's
 * character count. Roboto averages 0.45em per character here; 0.47 errs on the small side.
 */
.app-footer__text {
  font-size: min(var(--copyright-max-font-size), 100cqi / (var(--copyright-length) * 0.47));
  white-space: nowrap;
}
</style>
