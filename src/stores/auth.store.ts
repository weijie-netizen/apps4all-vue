import { useLocalStorage } from '@vueuse/core'
import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
import { getDomainSettings } from '@/services/content.api'
import { toErrorMessage } from '@/services/http'
import * as subscriptionApi from '@/services/subscription.api'
import { useLocaleStore } from '@/stores/locale.store'
import { extractUnsubscribeToken, normalizeAuthCode, sanitizeMsisdn } from '@/utils/auth-code'
import { UNSUBSCRIBE_OUTCOME_KIND } from '@/types/subscription'
import { getSiteContext } from '@/utils/site-context'
import type { Subscriber, UnsubscribeOutcome } from '@/types/subscription'

type SessionStatus = 'unknown' | 'active' | 'inactive'

/**
 * Campaigns that always unsubscribe through the operator, without the domain list's `is_unsub`
 * check, as on the old portal: ro.379.apps4all.vip isn't in the domain list at all.
 */
const ALWAYS_UNSUBSCRIBABLE_GCIDS = ['379']

export const useAuthStore = defineStore('auth', () => {
  // Same storage keys as the old site, so existing subscribers stay signed in.
  const authCode = useLocalStorage<string>('userTokenID_a4all', '')
  const msisdn = useLocalStorage<string>('userMsisdn_a4all', '')
  const gatewayCode = useLocalStorage<string>('userGateway_code_a4all', '')
  const countryCode = useLocalStorage<string>('userCountry_code_a4all', '')

  const sessionStatus = shallowRef<SessionStatus>('unknown')
  const isVerifyingSession = shallowRef(false)
  const isLoggingIn = shallowRef(false)
  const isUnsubscribing = shallowRef(false)
  const errorMessage = shallowRef<string | null>(null)
  let pendingSessionCheck: Promise<boolean> | null = null

  const isSubscribed = computed(() => sessionStatus.value === 'active')

  function saveSubscriber(subscriber: Subscriber): void {
    authCode.value = subscriber.authCode
    msisdn.value = subscriber.msisdn
    gatewayCode.value = subscriber.gatewayCode
    countryCode.value = subscriber.countryCode
    sessionStatus.value = 'active'
  }

  async function verifyAuthCode(rawAuthCode: string): Promise<boolean> {
    const normalizedAuthCode = normalizeAuthCode(rawAuthCode)
    if (normalizedAuthCode === '') return false
    isVerifyingSession.value = true
    errorMessage.value = null
    try {
      const subscriber = await subscriptionApi.getSubscriberByAuthCode(normalizedAuthCode)
      if (!subscriber) return false
      saveSubscriber(subscriber)
      pendingSessionCheck = Promise.resolve(true)
      return true
    } catch (error) {
      errorMessage.value = toErrorMessage(error)
      return false
    } finally {
      isVerifyingSession.value = false
    }
  }

  /** Checks the stored auth code once per page load; later calls reuse the result. */
  function ensureSession(): Promise<boolean> {
    if (pendingSessionCheck) return pendingSessionCheck
    if (authCode.value === '') {
      sessionStatus.value = 'inactive'
      return Promise.resolve(false)
    }
    pendingSessionCheck = verifyAuthCode(authCode.value).then((isActive) => {
      if (!isActive) {
        sessionStatus.value = 'inactive'
        pendingSessionCheck = null
      }
      return isActive
    })
    return pendingSessionCheck
  }

  async function loginWithMsisdn(rawMsisdn: string): Promise<Subscriber | null> {
    isLoggingIn.value = true
    errorMessage.value = null
    try {
      const subscriber = await subscriptionApi.getSubscriberByMsisdn(
        sanitizeMsisdn(rawMsisdn),
        getSiteContext().gcid
      )
      if (subscriber) {
        saveSubscriber(subscriber)
        pendingSessionCheck = Promise.resolve(true)
      }
      return subscriber
    } catch (error) {
      errorMessage.value = toErrorMessage(error)
      return null
    } finally {
      isLoggingIn.value = false
    }
  }

  /**
   * Asks the operator to end the subscription where this domain allows it (`is_unsub`, or a gcid
   * in ALWAYS_UNSUBSCRIBABLE_GCIDS). Elsewhere the subscription stays active. `null` on failure.
   */
  async function unsubscribe(): Promise<UnsubscribeOutcome | null> {
    isUnsubscribing.value = true
    errorMessage.value = null
    try {
      const siteContext = getSiteContext()
      if (!ALWAYS_UNSUBSCRIBABLE_GCIDS.includes(siteContext.gcid)) {
        const domainSettings = await getDomainSettings(siteContext.domain)
        if (!domainSettings?.allowsUnsubscribe) {
          return { kind: UNSUBSCRIBE_OUTCOME_KIND.StillSubscribed }
        }
      }

      const unsubscribeOutcome = await subscriptionApi.unsubscribe(
        extractUnsubscribeToken(authCode.value),
        siteContext.gcid
      )
      if (!unsubscribeOutcome) {
        errorMessage.value = useLocaleStore().t(
          'unsubscribe_failed',
          'Unsubscribe failed. Please try again later.'
        )
        return null
      }
      return unsubscribeOutcome
    } catch (error) {
      errorMessage.value = toErrorMessage(error)
      return null
    } finally {
      isUnsubscribing.value = false
    }
  }

  function clearSession(): void {
    authCode.value = ''
    msisdn.value = ''
    gatewayCode.value = ''
    countryCode.value = ''
    sessionStatus.value = 'inactive'
    pendingSessionCheck = null
  }

  function $reset(): void {
    clearSession()
    isVerifyingSession.value = false
    isLoggingIn.value = false
    isUnsubscribing.value = false
    errorMessage.value = null
  }

  return {
    authCode,
    msisdn,
    gatewayCode,
    countryCode,
    sessionStatus,
    isVerifyingSession,
    isLoggingIn,
    isUnsubscribing,
    errorMessage,
    isSubscribed,
    verifyAuthCode,
    ensureSession,
    loginWithMsisdn,
    unsubscribe,
    clearSession,
    $reset
  }
})
