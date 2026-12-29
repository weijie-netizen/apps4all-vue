const SMS_PROTOCOL = 'sms:'

/**
 * The operator's `sms:` link with its message `body` in capitals, as the old portal sent it
 * (operators expect keywords such as STOP). `null` for anything that isn't an `sms:` link, so no
 * other kind of address is ever opened.
 */
export function toSmsComposerUrl(redirectUrl: string): string | null {
  const trimmedUrl = redirectUrl.trim()
  if (!trimmedUrl.toLowerCase().startsWith(SMS_PROTOCOL)) return null

  const [smsRecipient = '', ...queryParts] = trimmedUrl.split('?')
  const smsParams = new URLSearchParams(queryParts.join('?'))
  const smsBody = smsParams.get('body')
  if (smsBody === null) return trimmedUrl

  smsParams.set('body', smsBody.toUpperCase())
  // encodeURIComponent, not URLSearchParams.toString(): messaging apps show its `+` for a space literally.
  const encodedQuery = [...smsParams.entries()]
    .map(
      ([paramName, paramValue]) =>
        `${encodeURIComponent(paramName)}=${encodeURIComponent(paramValue)}`
    )
    .join('&')
  return `${smsRecipient}?${encodedQuery}`
}
