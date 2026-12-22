<script setup lang="ts">
import { useLocaleStore } from '@/stores/locale.store'

const localeStore = useLocaleStore()
</script>

<template>
  <!-- Covers the layout's content area (not the header or menu) while the page loads. -->
  <div class="app-page-loading-overlay" role="status">
    <span class="app-page-loading-overlay__ring" aria-hidden="true" />
    <span class="visually-hidden">{{ localeStore.t('loading', 'Loading…') }}</span>
  </div>
</template>

<style scoped>
.app-page-loading-overlay {
  position: absolute;
  inset: 0;
  z-index: var(--z-page-loading);
  background: var(--color-bg);
}

/* Sticky, so the ring stays in the middle of the visible area even on a long, scrolled page. */
.app-page-loading-overlay__ring {
  position: sticky;
  top: calc((100dvh + var(--size-header-height) - var(--size-loading-ring)) / 2);
  display: block;
  width: var(--size-loading-ring);
  height: var(--size-loading-ring);
  margin: var(--space-12) auto 0;
  border: var(--size-loading-ring-stroke) solid var(--color-primary-soft);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: app-page-loading-spin 0.8s linear infinite;
}

@keyframes app-page-loading-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .app-page-loading-overlay__ring {
    animation: none;
  }
}
</style>
