<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { shallowRef, useId, watch } from 'vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useMsisdnPrefix } from '@/composables/useMsisdnPrefix'
import { useAuthStore } from '@/stores/auth.store'
import { useLocaleStore } from '@/stores/locale.store'

const emit = defineEmits<{
  loggedIn: []
}>()

const authStore = useAuthStore()
const localeStore = useLocaleStore()
const { isLoggingIn, errorMessage } = storeToRefs(authStore)
const { msisdnPrefix } = useMsisdnPrefix()

const msisdn = shallowRef('')
const isAccountInactive = shallowRef(false)
const inputId = useId()

watch(msisdnPrefix, (prefix) => {
  if (msisdn.value === '') msisdn.value = prefix
})

async function onSubmit(): Promise<void> {
  if (isLoggingIn.value) return
  isAccountInactive.value = false
  const subscriber = await authStore.loginWithMsisdn(msisdn.value)
  if (subscriber) {
    emit('loggedIn')
    return
  }
  isAccountInactive.value = errorMessage.value === null
}
</script>

<template>
  <form class="msisdn-login-form" novalidate @submit.prevent="onSubmit">
    <label :for="inputId" class="msisdn-login-form__label">
      {{ localeStore.t('mobile_number', 'Mobile number') }}
    </label>
    <input
      :id="inputId"
      v-model="msisdn"
      class="msisdn-login-form__input"
      type="tel"
      inputmode="tel"
      autocomplete="tel"
      required
    />
    <p v-if="errorMessage" class="msisdn-login-form__error" role="alert">{{ errorMessage }}</p>
    <p v-else-if="isAccountInactive" class="msisdn-login-form__error" role="alert">
      {{ localeStore.t('invalid_account', 'Invalid account. Subscribe to enjoy the services.') }}
    </p>
    <BaseButton type="submit" size="lg" is-block :is-loading="isLoggingIn">
      {{ localeStore.t('submit', 'Submit') }}
    </BaseButton>
  </form>
</template>

<style scoped>
.msisdn-login-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.msisdn-login-form__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-muted);
}

.msisdn-login-form__input {
  height: var(--size-control-lg);
  padding: 0 var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  font-size: var(--font-size-lg);
  letter-spacing: 0.04em;

  &:focus {
    border-color: var(--color-primary);
    outline: none;
  }
}

.msisdn-login-form__error {
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}
</style>
