export interface SubscriptionStatusDto {
  status?: string
  token?: string
  msisdn?: string
  gateway_code?: string
  country_code?: string
}

export interface Subscriber {
  authCode: string
  msisdn: string
  gatewayCode: string
  countryCode: string
}

export interface UnsubscribeResponseDto {
  status?: string
  /** `202` or `Nonimmediate Unsub` when the operator will finish the unsubscription later. */
  message?: string | number
  /** `redirect_url`: an `sms:` link the subscriber must send to confirm the unsubscription. */
  data?: { redirect_url?: string } | null
}

export const UNSUBSCRIBE_OUTCOME_KIND = {
  /** The operator ended the subscription. */
  Unsubscribed: 'unsubscribed',
  /** The operator accepted the request and confirms it later by SMS. */
  Pending: 'pending',
  /** The subscriber still has to send the operator an SMS; they stay signed in. */
  SmsConfirmation: 'sms-confirmation',
  /** This domain doesn't allow unsubscribing here; the subscription stays active. */
  StillSubscribed: 'still-subscribed'
} as const

export type UnsubscribeOutcome =
  | { kind: typeof UNSUBSCRIBE_OUTCOME_KIND.Unsubscribed }
  | { kind: typeof UNSUBSCRIBE_OUTCOME_KIND.Pending }
  | { kind: typeof UNSUBSCRIBE_OUTCOME_KIND.SmsConfirmation; smsUrl: string }
  | { kind: typeof UNSUBSCRIBE_OUTCOME_KIND.StillSubscribed }
