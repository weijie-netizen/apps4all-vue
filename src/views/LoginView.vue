<script setup lang="ts">
import { useRouter } from 'vue-router'
import MsisdnLoginForm from '@/components/subscription/MsisdnLoginForm.vue'
import { usePageTitle } from '@/composables/usePageTitle'
import { useLocaleStore } from '@/stores/locale.store'
import { APP_NAME } from '@/utils/brand'

interface Props {
  /** In-app path to return to after logging in. */
  redirectPath: string | null
}

const { redirectPath } = defineProps<Props>()

const router = useRouter()
const localeStore = useLocaleStore()

usePageTitle(() => localeStore.t('submit', 'Sign in'))

async function onLoggedIn(): Promise<void> {
  await router.replace(redirectPath ?? { name: 'home' })
}
</script>

<template>
  <section class="login-view">
    <h1 class="login-view__title">
      {{ localeStore.t('login_text', 'Subscribed to') }} {{ APP_NAME }}?
    </h1>
    <p class="login-view__intro">
      {{
        localeStore.t(
          'confirmation',
          'Then confirm your mobile number and get unlimited access to all our services!'
        )
      }}
    </p>
    <MsisdnLoginForm @logged-in="onLoggedIn" />
  </section>
</template>

<style scoped>
.login-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.login-view__title {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-black);
  line-height: var(--line-height-tight);
}

.login-view__intro {
  margin-bottom: var(--space-2);
  color: var(--color-text-muted);
}
</style>
