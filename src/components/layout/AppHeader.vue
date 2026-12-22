<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import BaseIcon from '@/components/base/BaseIcon.vue'
import ContentSearchCombobox from '@/components/content/ContentSearchCombobox.vue'
import NotificationsMenu from '@/components/notifications/NotificationsMenu.vue'
import { useAuthStore } from '@/stores/auth.store'
import { useLocaleStore } from '@/stores/locale.store'
import { APP_LOGO_URL, APP_NAME } from '@/utils/brand'

interface Props {
  isDesktop: boolean
}

const { isDesktop } = defineProps<Props>()

const emit = defineEmits<{
  openNavigation: []
  openSearch: []
}>()

const router = useRouter()
const localeStore = useLocaleStore()
const { isSubscribed } = storeToRefs(useAuthStore())

const homeUrl = computed(() => router.resolve({ name: 'home' }).href)
</script>

<template>
  <header class="app-header">
    <button
      v-if="!isDesktop"
      type="button"
      class="app-header__icon-button"
      :aria-label="localeStore.t('menu', 'Menu')"
      @click="emit('openNavigation')"
    >
      <BaseIcon name="menu" />
    </button>

    <!-- A plain link, not RouterLink: clicking the logo reloads the whole app on the home page. -->
    <a :href="homeUrl" class="app-header__brand">
      <img class="app-header__logo" :src="APP_LOGO_URL" :alt="APP_NAME" />
    </a>

    <div v-if="isDesktop && isSubscribed" class="app-header__search">
      <ContentSearchCombobox layout="dropdown" />
    </div>

    <div class="app-header__actions">
      <button
        v-if="!isDesktop && isSubscribed"
        type="button"
        class="app-header__icon-button"
        :aria-label="localeStore.t('search_short', 'Search')"
        @click="emit('openSearch')"
      >
        <BaseIcon name="search" />
      </button>
      <NotificationsMenu v-if="isSubscribed" />
    </div>
  </header>
</template>

<style scoped>
/* Phones and tablets: menu button | centred logo | search + notifications. */
.app-header {
  position: sticky;
  inset-block-start: 0;
  z-index: var(--z-sticky);
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: var(--space-2);
  height: var(--size-header-height);
  padding: 0 var(--space-2);
  background: var(--color-header);
  color: var(--color-header-text);
  box-shadow: var(--shadow-sm);
}

.app-header__icon-button {
  display: grid;
  place-items: center;
  width: var(--size-touch-target);
  height: var(--size-touch-target);
  border: none;
  border-radius: 50%;
  background: transparent;
  color: inherit;

  &:hover {
    background: var(--color-on-primary-hover);
  }
}

.app-header__brand {
  display: flex;
  align-items: center;
  padding: var(--space-1) var(--space-2);
}

.app-header__logo {
  height: var(--space-8);
  width: auto;
}

.app-header__search {
  grid-column: 2;
  width: 100%;
}

.app-header__actions {
  display: flex;
  grid-column: 3;
  justify-content: flex-end;
  align-items: center;
  gap: var(--space-1);
}

/* Desktop: logo | search box centred in the header | notifications. */
@media (min-width: 1024px) {
  .app-header {
    grid-template-columns: 1fr minmax(0, var(--size-search-max-width)) 1fr;
    gap: var(--space-6);
    padding: 0 var(--space-6);
  }

  .app-header__brand {
    justify-self: start;
  }

  .app-header__logo {
    margin-inline-start: var(--space-8);
  }
}
</style>
