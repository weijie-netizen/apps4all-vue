<script setup lang="ts">
import { onClickOutside, onKeyStroke } from '@vueuse/core'
import { defineAsyncComponent, shallowRef, useId, useTemplateRef } from 'vue'
import BaseIcon from '@/components/base/BaseIcon.vue'
import { useLocaleStore } from '@/stores/locale.store'

const NotificationsPanel = defineAsyncComponent(() => import('./NotificationsPanel.vue'))

const localeStore = useLocaleStore()

const notificationsMenu = useTemplateRef<HTMLElement>('notificationsMenu')
const isPanelOpen = shallowRef(false)
const panelId = useId()

function togglePanel(): void {
  isPanelOpen.value = !isPanelOpen.value
}

function closePanel(): void {
  isPanelOpen.value = false
}

onClickOutside(notificationsMenu, closePanel)
onKeyStroke('Escape', closePanel)
</script>

<template>
  <div ref="notificationsMenu" class="notifications-menu">
    <button
      type="button"
      class="notifications-menu__trigger"
      :aria-label="localeStore.t('notification', 'Notifications')"
      :aria-expanded="isPanelOpen"
      :aria-controls="panelId"
      @click="togglePanel"
    >
      <BaseIcon name="bell" />
    </button>
    <NotificationsPanel
      v-if="isPanelOpen"
      :id="panelId"
      class="notifications-menu__panel"
      @navigate="closePanel"
    />
  </div>
</template>

<style scoped>
.notifications-menu {
  position: relative;
}

.notifications-menu__trigger {
  display: grid;
  place-items: center;
  width: var(--size-touch-target);
  height: var(--size-touch-target);
  border: none;
  border-radius: 50%;
  background: transparent;
  color: inherit;

  &:hover,
  &[aria-expanded='true'] {
    background: var(--color-on-primary-hover);
  }
}

.notifications-menu__panel {
  position: absolute;
  inset-block-start: calc(100% + var(--space-2));
  inset-inline-end: 0;
  z-index: var(--z-dropdown);
}
</style>
