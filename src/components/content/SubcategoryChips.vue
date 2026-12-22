<script setup lang="ts">
import BaseHorizontalScroller from '@/components/base/BaseHorizontalScroller.vue'
import type { SubcategoryChip } from '@/composables/useCategoryPage'

interface Props {
  subcategoryChips: SubcategoryChip[]
  selectedSubcategorySlug: string | null
  allLabel: string
  label: string
}

const { subcategoryChips, selectedSubcategorySlug, allLabel, label } = defineProps<Props>()

const emit = defineEmits<{
  subcategorySelected: [subcategorySlug: string | null]
}>()
</script>

<template>
  <BaseHorizontalScroller :label="label">
    <li>
      <button
        type="button"
        class="subcategory-chip"
        :aria-pressed="selectedSubcategorySlug === null"
        @click="emit('subcategorySelected', null)"
      >
        {{ allLabel }}
      </button>
    </li>
    <li v-for="subcategoryChip in subcategoryChips" :key="subcategoryChip.slug">
      <button
        type="button"
        class="subcategory-chip"
        :aria-pressed="selectedSubcategorySlug === subcategoryChip.slug"
        @click="emit('subcategorySelected', subcategoryChip.slug)"
      >
        {{ subcategoryChip.title }}
      </button>
    </li>
  </BaseHorizontalScroller>
</template>

<style scoped>
.subcategory-chip {
  min-height: var(--size-control-sm);
  padding: var(--space-2) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  white-space: nowrap;
  transition: background-color var(--duration-fast) var(--easing-standard);

  &:hover {
    background: var(--color-surface-muted);
  }

  &[aria-pressed='true'] {
    border-color: var(--color-primary);
    background: var(--color-primary);
    color: var(--color-primary-contrast);
  }
}
</style>
