<script setup lang="ts">
interface Props {
  shape?: 'line' | 'block' | 'square'
}

const { shape = 'line' } = defineProps<Props>()
</script>

<template>
  <span class="base-skeleton" :class="`base-skeleton--${shape}`" aria-hidden="true" />
</template>

<style scoped>
.base-skeleton {
  display: block;
  background: linear-gradient(
    90deg,
    var(--color-surface-muted) 0%,
    var(--color-border) 50%,
    var(--color-surface-muted) 100%
  );
  background-size: 200% 100%;
  animation: base-skeleton-shimmer 1.4s ease-in-out infinite;
}

.base-skeleton--line {
  width: 100%;
  height: 0.9em;
  border-radius: var(--radius-sm);
}

.base-skeleton--block {
  width: 100%;
  height: 100%;
  border-radius: var(--radius-lg);
}

.base-skeleton--square {
  width: 100%;
  aspect-ratio: 1;
  border-radius: var(--radius-lg);
}

@keyframes base-skeleton-shimmer {
  to {
    background-position: -200% 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .base-skeleton {
    animation: none;
  }
}
</style>
