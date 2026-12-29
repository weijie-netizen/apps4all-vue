import { storeToRefs } from 'pinia'
import type { Ref } from 'vue'
import { useAuthStore } from '@/stores/auth.store'
import { useNotificationsStore } from '@/stores/notifications.store'
import { UNSUBSCRIBE_OUTCOME_KIND } from '@/types/subscription'
import type { UnsubscribeOutcome } from '@/types/subscription'

export interface Logout {
  isUnsubscribing: Ref<boolean>
  /**
   * Asks the operator to end the subscription. The session ends only once the operator has
   * accepted (unsubscribed or pending); while an SMS is still needed, or where this domain doesn't
   * allow unsubscribing, the subscriber stays signed in.
   */
  unsubscribe: () => Promise<UnsubscribeOutcome | null>
  /** Clears the session without calling the API. */
  endExpiredSession: () => void
}

const SESSION_ENDING_OUTCOMES: UnsubscribeOutcome['kind'][] = [
  UNSUBSCRIBE_OUTCOME_KIND.Unsubscribed,
  UNSUBSCRIBE_OUTCOME_KIND.Pending
]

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
    if (unsubscribeOutcome && SESSION_ENDING_OUTCOMES.includes(unsubscribeOutcome.kind)) {
      resetUserStores()
    }
    return unsubscribeOutcome
  }

  function endExpiredSession(): void {
    authStore.clearSession()
    resetUserStores()
  }

  return { isUnsubscribing, unsubscribe, endExpiredSession }
}
