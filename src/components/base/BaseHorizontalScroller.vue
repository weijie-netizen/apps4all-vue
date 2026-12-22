<script setup lang="ts">
interface Props {
  label: string
}

const { label } = defineProps<Props>()

defineSlots<{
  default(): unknown
}>()
</script>

<template>
  <ul class="base-horizontal-scroller" :aria-label="label">
    <slot />
  </ul>
</template>

<style scoped>
.base-horizontal-scroller {
  display: flex;
  gap: var(--space-2);
  margin: 0;
  padding: var(--space-1) 0 var(--space-2);
  list-style: none;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x proximity;
  scrollbar-width: thin;

  & > :deep(li) {
    flex-shrink: 0;
    scroll-snap-align: start;
  }
}
</style>
