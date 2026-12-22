<script setup lang="ts">
import { useTimeoutFn } from '@vueuse/core'
import { storeToRefs } from 'pinia'
import { computed, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseDialog from '@/components/base/BaseDialog.vue'
import { useLogout } from '@/composables/useLogout'
import { useAuthStore } from '@/stores/auth.store'
import { useLocaleStore } from '@/stores/locale.store'
import { APP_NAME } from '@/utils/brand'

const SUCCESS_MESSAGE_DURATION_MS = 1500

const emit = defineEmits<{
  close: []
}>()

const router = useRouter()
const localeStore = useLocaleStore()
const { errorMessage } = storeToRefs(useAuthStore())
const { isUnsubscribing, unsubscribe } = useLogout()

const hasUnsubscribed = shallowRef(false)

const { start: goToLoginAfterMessage } = useTimeoutFn(
  () => void router.replace({ name: 'login' }),
  SUCCESS_MESSAGE_DURATION_MS,
  { immediate: false }
)

const dialogTitle = computed(() =>
  hasUnsubscribed.value
    ? `${localeStore.t('unsub_success', 'You have unsubscribed from')} ${APP_NAME}.`
    : localeStore.t('unsub_confirmation', 'Are you sure you want to unsubscribe?')
)

async function onConfirm(): Promise<void> {
  if (isUnsubscribing.value) return
  const unsubscribeOutcome = await unsubscribe()
  if (unsubscribeOutcome === 'unsubscribed') {
    hasUnsubscribed.value = true
    goToLoginAfterMessage()
  } else if (unsubscribeOutcome === 'signed-out') {
    await router.replace({ name: 'login' })
  }
}
</script>

<template>
  <BaseDialog
    :title="dialogTitle"
    :close-label="localeStore.t('close', 'Close')"
    @close="emit('close')"
  >
    <p v-if="errorMessage && !hasUnsubscribed" class="unsubscribe-dialog__error" role="alert">
      {{ errorMessage }}
    </p>
    <template v-if="!hasUnsubscribed" #footer>
      <BaseButton variant="ghost" is-block :is-disabled="isUnsubscribing" @click="emit('close')">
        {{ localeStore.t('no', 'No') }}
      </BaseButton>
      <BaseButton is-block :is-loading="isUnsubscribing" @click="onConfirm">
        {{ localeStore.t('yes', 'Yes') }}
      </BaseButton>
    </template>
  </BaseDialog>
</template>

<style scoped>
.unsubscribe-dialog__error {
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}
</style>
