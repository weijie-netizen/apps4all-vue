import { http } from '@/services/http'
import type {
  Subscriber,
  SubscriptionStatusDto,
  UnsubscribeResponseDto
} from '@/types/subscription'

const ACTIVE_STATUS = 'active'
const UNSUBSCRIBE_SUCCESS_STATUS = 'success'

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

/** `true` when the operator confirmed the unsubscription. */
export async function unsubscribe(unsubscribeToken: string, gcid: string): Promise<boolean> {
  const responseBody = await http.post<UnsubscribeResponseDto>(subscriptionUrl('/unsub'), {
    token: unsubscribeToken,
    gid: gcid
  })
  return responseBody.status === UNSUBSCRIBE_SUCCESS_STATUS
}
