<script setup lang="ts">
import AppNavigation from './AppNavigation.vue'
</script>

<template>
  <aside class="app-sidebar">
    <AppNavigation />
  </aside>
</template>

<style scoped>
.app-sidebar {
  position: sticky;
  inset-block-start: var(--size-header-height);
  width: var(--size-sidebar-width);
  height: calc(100dvh - var(--size-header-height));
  flex-shrink: 0;
  overflow-y: auto;
  padding: var(--space-6) var(--space-4);
  border-inline-end: 1px solid var(--color-border);
  background: var(--color-surface);
}
</style>
