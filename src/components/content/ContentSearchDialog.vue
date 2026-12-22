<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import BaseDialog from '@/components/base/BaseDialog.vue'
import { useLocaleStore } from '@/stores/locale.store'
import ContentSearchCombobox from './ContentSearchCombobox.vue'

const emit = defineEmits<{
  close: []
}>()

const localeStore = useLocaleStore()

const isOpen = shallowRef(true)

const dialogTitle = computed(() => localeStore.t('search_short', 'Search'))
</script>

<template>
  <BaseDialog
    v-model:open="isOpen"
    :title="dialogTitle"
    placement="fullscreen"
    is-title-hidden
    :has-close-button="false"
    @close="emit('close')"
  >
    <ContentSearchCombobox
      layout="page"
      class="content-search-dialog"
      @result-selected="isOpen = false"
      @cancel="isOpen = false"
    />
  </BaseDialog>
</template>

<style scoped>
.content-search-dialog {
  height: 100%;
}
</style>
