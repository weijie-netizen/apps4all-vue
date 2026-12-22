<script setup lang="ts">
interface Props {
  type?: 'button' | 'submit' | 'reset'
  variant?: 'primary' | 'secondary' | 'ghost' | 'inverse'
  size?: 'sm' | 'md' | 'lg'
  isLoading?: boolean
  isDisabled?: boolean
  isBlock?: boolean
}

const {
  type = 'button',
  variant = 'primary',
  size = 'md',
  isLoading = false,
  isDisabled = false,
  isBlock = false
} = defineProps<Props>()

const emit = defineEmits<{
  click: [event: MouseEvent]
}>()

function onClick(event: MouseEvent): void {
  emit('click', event)
}
</script>

<template>
  <button
    :type="type"
    class="base-button"
    :class="[`base-button--${variant}`, `base-button--${size}`, { 'base-button--block': isBlock }]"
    :disabled="isDisabled || isLoading"
    :aria-busy="isLoading"
    @click="onClick"
  >
    <span v-if="isLoading" class="base-button__spinner" aria-hidden="true" />
    <slot />
  </button>
</template>

<style scoped>
.base-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: var(--size-touch-target);
  padding: var(--space-2) var(--space-5);
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  white-space: nowrap;
  text-decoration: none;
  transition:
    background-color var(--duration-fast) var(--easing-standard),
    transform var(--duration-fast) var(--easing-standard);

  &:active:not(:disabled) {
    transform: scale(0.97);
  }

  &:disabled {
    opacity: 0.6;
  }
}

.base-button--sm {
  min-height: var(--size-control-sm);
  padding: var(--space-1) var(--space-4);
  font-size: var(--font-size-xs);
}

.base-button--lg {
  min-height: var(--size-control-lg);
  padding: var(--space-3) var(--space-8);
  font-size: var(--font-size-md);
}

.base-button--block {
  width: 100%;
}

.base-button--primary {
  background: var(--color-primary);
  color: var(--color-primary-contrast);
  box-shadow: var(--shadow-sm);

  &:hover:not(:disabled) {
    background: var(--color-primary-strong);
  }
}

.base-button--secondary {
  background: var(--color-primary-soft);
  color: var(--color-primary-strong);

  &:hover:not(:disabled) {
    background: var(--color-border);
  }
}

.base-button--ghost {
  background: transparent;
  border-color: var(--color-border);
  color: var(--color-text);

  &:hover:not(:disabled) {
    background: var(--color-surface-muted);
  }
}

.base-button--inverse {
  background: var(--color-surface);
  color: var(--color-primary-strong);

  &:hover:not(:disabled) {
    background: var(--color-primary-soft);
  }
}

.base-button__spinner {
  width: 1em;
  height: 1em;
  border: 2px solid currentColor;
  border-inline-end-color: transparent;
  border-radius: 50%;
  animation: base-button-spin 0.7s linear infinite;
}

@keyframes base-button-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .base-button__spinner {
    animation: none;
  }
}
</style>
