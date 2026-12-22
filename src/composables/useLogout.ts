import { storeToRefs } from 'pinia'
import type { Ref } from 'vue'
import { useAuthStore } from '@/stores/auth.store'
import { useNotificationsStore } from '@/stores/notifications.store'
import type { UnsubscribeOutcome } from '@/stores/auth.store'

export interface Logout {
  isUnsubscribing: Ref<boolean>
  /** Ends the subscription (or the local session where the operator doesn't allow unsubscribing). */
  unsubscribe: () => Promise<UnsubscribeOutcome | null>
  /** Clears the session without calling the API. */
  endExpiredSession: () => void
}

export function useLogout(): Logout {
  const authStore = useAuthStore()
  const notificationsStore = useNotificationsStore()
  const { isUnsubscribing } = storeToRefs(authStore)

  function resetUserStores(): void {
    authStore.$reset()
    notificationsStore.$reset()
  }

  async function unsubscribe(): Promise<UnsubscribeOutcome | null> {
    const unsubscribeOutcome = await authStore.unsubscribe()
    if (unsubscribeOutcome) resetUserStores()
    return unsubscribeOutcome
  }

  function endExpiredSession(): void {
    authStore.clearSession()
    resetUserStores()
  }

  return { isUnsubscribing, unsubscribe, endExpiredSession }
}
