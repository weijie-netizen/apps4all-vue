<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import AppFooter from '@/components/layout/AppFooter.vue'
import LanguageSelect from '@/components/locale/LanguageSelect.vue'
import { useLocaleStore } from '@/stores/locale.store'
import { APP_LOGO_URL, APP_NAME } from '@/utils/brand'

const localeStore = useLocaleStore()
// Same switch as the default layout's sidebar.
const isDesktop = useMediaQuery('(min-width: 1024px)')
</script>

<template>
  <div class="auth-layout">
    <div class="auth-layout__body">
      <header class="auth-layout__header">
        <img class="auth-layout__logo" :src="APP_LOGO_URL" :alt="APP_NAME" />
        <div class="auth-layout__language">
          <LanguageSelect />
        </div>
      </header>
      <main class="auth-layout__card">
        <RouterView />
      </main>
      <RouterLink :to="{ name: 'privacy' }" class="auth-layout__privacy">
        {{ localeStore.t('privacy', 'Privacy Policy') }}
      </RouterLink>
      <!-- Desktop only: on mobile the copyright shows only on the Privacy page. -->
      <AppFooter v-if="isDesktop" class="auth-layout__footer" />
    </div>
  </div>
</template>

<style scoped>
.auth-layout {
  min-height: 100dvh;
}

.auth-layout__body {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-6);
  min-height: 100dvh;
  padding: var(--space-6) var(--space-4);
  background: linear-gradient(160deg, var(--color-hero-start) 0%, var(--color-hero-end) 100%);
}

.auth-layout__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  width: 100%;
  max-width: var(--size-dialog-max-width);
}

.auth-layout__logo {
  height: var(--space-10);
  width: auto;
}

.auth-layout__language {
  min-width: 0;
}

.auth-layout__card {
  width: 100%;
  max-width: var(--size-dialog-max-width);
  padding: var(--space-8) var(--space-6);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-lg);
}

.auth-layout__privacy {
  color: var(--color-primary-contrast);
  font-size: var(--font-size-sm);
  opacity: 0.85;

  &:hover {
    opacity: 1;
  }
}

@media (min-width: 768px) {
  .auth-layout__body {
    justify-content: center;
  }

  .auth-layout__card {
    padding: var(--space-10);
  }
}

@media (min-width: 1024px) {
  /* The copyright sits on the gradient; the extra bottom padding keeps the content clear of it. */
  .auth-layout__body {
    position: relative;
    padding-block-end: calc(var(--space-6) + var(--size-footer-height));
  }

  /* Just the copyright line in the bottom corner, light on the gradient like the privacy link.
     Two classes, so this colour wins over the footer's own muted text colour. */
  .auth-layout .auth-layout__footer {
    position: absolute;
    inset-inline: 0;
    inset-block-end: 0;
    padding-inline: var(--space-8);
    color: var(--color-primary-contrast);
    opacity: 0.85;
  }
}
</style>
