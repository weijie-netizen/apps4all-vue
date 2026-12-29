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
import { UNSUBSCRIBE_OUTCOME_KIND } from '@/types/subscription'
import { APP_NAME } from '@/utils/brand'
import type { UnsubscribeOutcome } from '@/types/subscription'

const SUCCESS_MESSAGE_DURATION_MS = 1500

const emit = defineEmits<{
  close: []
}>()

const router = useRouter()
const localeStore = useLocaleStore()
const { errorMessage } = storeToRefs(useAuthStore())
const { isUnsubscribing, unsubscribe } = useLogout()

/** `null` until the operator has answered (and again after a failure, to allow a retry). */
const unsubscribeOutcome = shallowRef<UnsubscribeOutcome | null>(null)

const { start: goToLoginAfterMessage } = useTimeoutFn(
  () => void router.replace({ name: 'login' }),
  SUCCESS_MESSAGE_DURATION_MS,
  { immediate: false }
)

const outcomeKind = computed(() => unsubscribeOutcome.value?.kind ?? null)
/** Unsubscribed or pending: the session has already ended, so closing leads to the login page. */
const hasEndedSession = computed(
  () =>
    outcomeKind.value === UNSUBSCRIBE_OUTCOME_KIND.Unsubscribed ||
    outcomeKind.value === UNSUBSCRIBE_OUTCOME_KIND.Pending
)
const smsUrl = computed(() =>
  unsubscribeOutcome.value?.kind === UNSUBSCRIBE_OUTCOME_KIND.SmsConfirmation
    ? unsubscribeOutcome.value.smsUrl
    : null
)
const dialogTitle = computed(() => {
  if (outcomeKind.value === null) {
    return localeStore.t('unsub_confirmation', 'Are you sure you want to unsubscribe?')
  }
  if (outcomeKind.value === UNSUBSCRIBE_OUTCOME_KIND.Unsubscribed) {
    return `${localeStore.t('unsub_success', 'You have unsubscribed from')} ${APP_NAME}.`
  }
  return localeStore.t('unsubscribe', 'Unsubscribe')
})
const outcomeMessage = computed(() => {
  switch (outcomeKind.value) {
    case UNSUBSCRIBE_OUTCOME_KIND.Pending:
      return localeStore.t(
        'unsub_pending',
        'Your cancellation request to {app} is currently being processed. You will receive a confirmation SMS once the cancellation is successfully completed.',
        { app: APP_NAME }
      )
    case UNSUBSCRIBE_OUTCOME_KIND.SmsConfirmation:
      return localeStore.t(
        'unsub_sms_confirmation',
        'To finish unsubscribing, send the SMS that has opened in your messaging app.'
      )
    case UNSUBSCRIBE_OUTCOME_KIND.StillSubscribed:
      return localeStore.t(
        'unsub_still_active',
        'Your subscription is still active. To unsubscribe, please contact your mobile operator.'
      )
    default:
      return ''
  }
})
/** Every answer gets a Close button, except "unsubscribed", which moves on to the login page by itself. */
const hasCloseButton = computed(
  () => outcomeKind.value !== null && outcomeKind.value !== UNSUBSCRIBE_OUTCOME_KIND.Unsubscribed
)

async function onConfirm(): Promise<void> {
  if (isUnsubscribing.value) return
  const nextOutcome = await unsubscribe()
  unsubscribeOutcome.value = nextOutcome
  if (nextOutcome?.kind === UNSUBSCRIBE_OUTCOME_KIND.Unsubscribed) {
    goToLoginAfterMessage()
  } else if (nextOutcome?.kind === UNSUBSCRIBE_OUTCOME_KIND.SmsConfirmation) {
    // Opens the messaging app with the operator's text filled in; the "Open SMS" link stays as a backup.
    window.location.assign(nextOutcome.smsUrl)
  }
}

function onDialogClose(): void {
  if (hasEndedSession.value) void router.replace({ name: 'login' })
  emit('close')
}
</script>

<template>
  <BaseDialog
    :title="dialogTitle"
    :close-label="localeStore.t('close', 'Close')"
    @close="onDialogClose"
  >
    <p v-if="errorMessage && outcomeKind === null" class="unsubscribe-dialog__error" role="alert">
      {{ errorMessage }}
    </p>
    <p v-if="outcomeMessage" class="unsubscribe-dialog__message" role="status">
      {{ outcomeMessage }}
    </p>
    <template v-if="outcomeKind === null" #footer>
      <BaseButton variant="ghost" is-block :is-disabled="isUnsubscribing" @click="emit('close')">
        {{ localeStore.t('no', 'No') }}
      </BaseButton>
      <BaseButton is-block :is-loading="isUnsubscribing" @click="onConfirm">
        {{ localeStore.t('yes', 'Yes') }}
      </BaseButton>
    </template>
    <template v-else-if="hasCloseButton" #footer>
      <BaseButton :variant="smsUrl ? 'ghost' : 'primary'" is-block @click="onDialogClose">
        {{ localeStore.t('close', 'Close') }}
      </BaseButton>
      <a v-if="smsUrl" :href="smsUrl" class="unsubscribe-dialog__sms-link">
        {{ localeStore.t('open_sms', 'Open SMS') }}
      </a>
    </template>
  </BaseDialog>
</template>

<style scoped>
.unsubscribe-dialog__error {
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}

.unsubscribe-dialog__message {
  color: var(--color-text);
  font-size: var(--font-size-sm);
  line-height: var(--line-height-base);
}

/* Styled like a primary BaseButton: a link, because it opens the messaging app rather than calling the API. */
.unsubscribe-dialog__sms-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: var(--size-touch-target);
  padding: var(--space-2) var(--space-5);
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  color: var(--color-primary-contrast);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  text-decoration: none;
  box-shadow: var(--shadow-sm);

  &:hover {
    background: var(--color-primary-strong);
  }
}
</style>
