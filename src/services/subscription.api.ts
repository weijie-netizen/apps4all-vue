import { http } from '@/services/http'
import { UNSUBSCRIBE_OUTCOME_KIND } from '@/types/subscription'
import { toSmsComposerUrl } from '@/utils/sms-link'
import type {
  Subscriber,
  SubscriptionStatusDto,
  UnsubscribeOutcome,
  UnsubscribeResponseDto
} from '@/types/subscription'

const ACTIVE_STATUS = 'active'
const UNSUBSCRIBE_SUCCESS_STATUS = 'success'
/** Replies to a request the operator accepted but finishes later, confirming it by SMS. */
const PENDING_UNSUBSCRIBE_MESSAGES = ['202', 'Nonimmediate Unsub']

function subscriptionUrl(path: string): string {
  return `${import.meta.env.VITE_SUBSCRIPTION_API_BASE_URL}${path}`
}

/** `null` when the subscription isn't active. */
function mapActiveSubscriber(
  statusDto: SubscriptionStatusDto,
  authCode: string
): Subscriber | null {
  if (statusDto.status !== ACTIVE_STATUS) return null
  return {
    authCode,
    msisdn: statusDto.msisdn ?? '',
    gatewayCode: statusDto.gateway_code ?? '',
    countryCode: statusDto.country_code ?? ''
  }
}

export async function getSubscriberByAuthCode(authCode: string): Promise<Subscriber | null> {
  const statusDto = await http.get<SubscriptionStatusDto>(subscriptionUrl('/auth'), {
    params: { code: authCode, verbose: 1 }
  })
  return mapActiveSubscriber(statusDto, authCode)
}

export async function getSubscriberByMsisdn(
  msisdn: string,
  gcid: string
): Promise<Subscriber | null> {
  const statusDto = await http.get<SubscriptionStatusDto>(subscriptionUrl('/auth'), {
    params: { msisdn, gcid, verbose: 1 }
  })
  return mapActiveSubscriber(statusDto, statusDto.token ?? '')
}

/**
 * What the operator did with the unsubscribe request; `null` when it refused it. A success reply
 * may still need an SMS from the subscriber (`data.redirect_url`, only `sms:` links are accepted)
 * or finish later (`202` / `Nonimmediate Unsub`).
 */
export async function unsubscribe(
  unsubscribeToken: string,
  gcid: string
): Promise<UnsubscribeOutcome | null> {
  const responseBody = await http.post<UnsubscribeResponseDto>(subscriptionUrl('/unsub'), {
    token: unsubscribeToken,
    gid: gcid
  })
  if (responseBody.status !== UNSUBSCRIBE_SUCCESS_STATUS) return null

  const smsUrl = toSmsComposerUrl(responseBody.data?.redirect_url ?? '')
  if (smsUrl) return { kind: UNSUBSCRIBE_OUTCOME_KIND.SmsConfirmation, smsUrl }
  if (PENDING_UNSUBSCRIBE_MESSAGES.includes(String(responseBody.message ?? ''))) {
    return { kind: UNSUBSCRIBE_OUTCOME_KIND.Pending }
  }
  return { kind: UNSUBSCRIBE_OUTCOME_KIND.Unsubscribed }
}
