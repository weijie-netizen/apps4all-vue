<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import BaseSkeleton from '@/components/base/BaseSkeleton.vue'
import { useContentDetailRoute } from '@/composables/useContentDetailRoute'
import { useLocaleStore } from '@/stores/locale.store'
import { useNotificationsStore } from '@/stores/notifications.store'
import { pickTranslatedTitle } from '@/utils/translated-title'

const emit = defineEmits<{
  navigate: []
}>()

const localeStore = useLocaleStore()
const notificationsStore = useNotificationsStore()
const { notifications, isLoading, hasLoaded, errorMessage } = storeToRefs(notificationsStore)
const { contentDetailLocation } = useContentDetailRoute()

const notificationRows = computed(() =>
  notifications.value.map((notification) => ({
    ...notification,
    // Notifications carry only the translations; their English one is the subcategory's name.
    subcategoryTitle: localeStore.translateSubcategory(
      pickTranslatedTitle(notification.subcategoryTitles, 'english'),
      notification.subcategoryTitles
    )
  }))
)
const isEmpty = computed(() => hasLoaded.value && notifications.value.length === 0)

if (!hasLoaded.value) void notificationsStore.fetchNotifications()
</script>

<template>
  <section class="notifications-panel" :aria-label="localeStore.t('notification', 'Notifications')">
    <h2 class="notifications-panel__title">{{ localeStore.t('notification', 'Notifications') }}</h2>

    <div v-if="isLoading && !hasLoaded" class="notifications-panel__loading" aria-busy="true">
      <BaseSkeleton />
      <BaseSkeleton />
      <BaseSkeleton />
    </div>
    <p v-else-if="errorMessage" class="notifications-panel__message" role="alert">
      {{ errorMessage }}
    </p>
    <p v-else-if="isEmpty" class="notifications-panel__message">
      {{ localeStore.t('no_notifications', 'You are all caught up.') }}
    </p>
    <ul v-else class="notifications-panel__list">
      <li v-for="notificationRow in notificationRows" :key="notificationRow.id">
        <RouterLink
          :to="contentDetailLocation(notificationRow.id)"
          class="notifications-panel__item"
          @click="emit('navigate')"
        >
          <img
            class="notifications-panel__icon"
            :src="notificationRow.iconUrl"
            alt=""
            loading="lazy"
          />
          <span class="notifications-panel__text">
            <span class="notifications-panel__name">{{ notificationRow.title }}</span>
            <span class="notifications-panel__subcategory">{{
              notificationRow.subcategoryTitle
            }}</span>
          </span>
        </RouterLink>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.notifications-panel {
  width: min(var(--size-popover-width), calc(100vw - var(--space-8)));
  max-height: 70vh;
  overflow-y: auto;
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-lg);
}

.notifications-panel__title {
  margin-bottom: var(--space-3);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  text-transform: capitalize;
}

.notifications-panel__loading {
  display: grid;
  gap: var(--space-3);
}

.notifications-panel__message {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.notifications-panel__list {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.notifications-panel__item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2);
  border-radius: var(--radius-md);
  color: inherit;
  text-decoration: none;

  &:hover {
    background: var(--color-surface-muted);
  }
}

.notifications-panel__icon {
  flex-shrink: 0;
  width: var(--size-app-icon-sm);
  height: var(--size-app-icon-sm);
  border-radius: var(--radius-md);
  object-fit: cover;
  background: var(--color-surface-muted);
}

.notifications-panel__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.notifications-panel__name {
  overflow: hidden;
  font-weight: var(--font-weight-medium);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.notifications-panel__subcategory {
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
}
</style>
