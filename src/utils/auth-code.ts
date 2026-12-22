/** Auth codes in marketing links use `_` where the API expects `p` (`264_2` → `264p2`). */
export function normalizeAuthCode(rawAuthCode: string): string {
  return rawAuthCode.trim().replace(/_/g, 'p')
}

/** The unsubscribe API wants only the part after the `_` or `P` separator, as on the old site. */
export function extractUnsubscribeToken(authCode: string): string {
  if (authCode.includes('_')) return authCode.split('_')[1] ?? authCode
  if (authCode.includes('P')) return authCode.split('P')[1] ?? authCode
  return authCode
}

/** MSISDN as typed by the user, reduced to letters and digits. */
export function sanitizeMsisdn(rawMsisdn: string): string {
  return rawMsisdn.replace(/[^a-zA-Z0-9]/g, '')
}
