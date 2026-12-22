import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import { getNotifications } from '@/services/content.api'
import { toErrorMessage } from '@/services/http'
import type { ContentNotification } from '@/types/content'

export const useNotificationsStore = defineStore('notifications', () => {
  const notifications = shallowRef<ContentNotification[]>([])
  const isLoading = shallowRef(false)
  const hasLoaded = shallowRef(false)
  const errorMessage = shallowRef<string | null>(null)

  async function fetchNotifications(): Promise<void> {
    isLoading.value = true
    errorMessage.value = null
    try {
      notifications.value = await getNotifications()
      hasLoaded.value = true
    } catch (error) {
      errorMessage.value = toErrorMessage(error)
    } finally {
      isLoading.value = false
    }
  }

  function $reset(): void {
    notifications.value = []
    isLoading.value = false
    hasLoaded.value = false
    errorMessage.value = null
  }

  return { notifications, isLoading, hasLoaded, errorMessage, fetchNotifications, $reset }
})
