<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { usePageTitle } from '@/composables/usePageTitle'
import { useAuthStore } from '@/stores/auth.store'
import { useLocaleStore } from '@/stores/locale.store'
import { APP_LOGO_URL, APP_NAME } from '@/utils/brand'

interface Props {
  authCode: string
}

const { authCode } = defineProps<Props>()

const router = useRouter()
const authStore = useAuthStore()
const localeStore = useLocaleStore()

usePageTitle(() => localeStore.t('loading', 'Loading…'))

onMounted(async () => {
  // A marketing link's code wins; if it's no longer active, an earlier stored session still counts.
  const isSubscribed =
    (await authStore.verifyAuthCode(authCode)) || (await authStore.ensureSession())
  await router.replace(isSubscribed ? { name: 'home' } : { name: 'login' })
})
</script>

<template>
  <main class="auth-code-view" aria-busy="true">
    <img class="auth-code-view__logo" :src="APP_LOGO_URL" :alt="APP_NAME" />
    <span class="auth-code-view__spinner" aria-hidden="true" />
    <p class="auth-code-view__status">{{ localeStore.t('loading', 'Loading…') }}</p>
  </main>
</template>

<style scoped>
.auth-code-view {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-5);
  min-height: 100dvh;
  background: linear-gradient(160deg, var(--color-hero-start) 0%, var(--color-hero-end) 100%);
  color: var(--color-primary-contrast);
}

.auth-code-view__logo {
  height: var(--space-12);
  width: auto;
}

.auth-code-view__spinner {
  width: var(--space-10);
  height: var(--space-10);
  border: 4px solid var(--color-on-primary-hover);
  border-block-start-color: var(--color-primary-contrast);
  border-radius: 50%;
  animation: auth-code-spin 0.8s linear infinite;
}

@keyframes auth-code-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .auth-code-view__spinner {
    animation: none;
  }
}
</style>
