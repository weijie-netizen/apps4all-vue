<script setup lang="ts">
import DOMPurify from 'dompurify'
import { computed } from 'vue'

interface Props {
  html: string
}

const { html } = defineProps<Props>()

const sanitizedHtml = computed(() => DOMPurify.sanitize(html))
</script>

<template>
  <div class="base-safe-html" v-html="sanitizedHtml" />
</template>
