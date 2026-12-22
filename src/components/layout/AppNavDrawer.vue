<script setup lang="ts">
import BaseDialog from '@/components/base/BaseDialog.vue'
import { useLocaleStore } from '@/stores/locale.store'
import { APP_NAME } from '@/utils/brand'
import AppNavigation from './AppNavigation.vue'

const emit = defineEmits<{
  close: []
}>()

const localeStore = useLocaleStore()
</script>

<template>
  <BaseDialog
    :title="APP_NAME"
    placement="start"
    :close-label="localeStore.t('close', 'Close')"
    @close="emit('close')"
  >
    <AppNavigation @navigate="emit('close')" />
  </BaseDialog>
</template>
