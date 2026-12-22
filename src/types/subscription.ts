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
}
