/** gcid used when the hostname has no second label (same default as the old site). */
const DEFAULT_GCID = '269'

const LOCAL_HOSTNAME_PATTERN = /^(localhost|127\.0\.0\.1|\[::1\]|\d{1,3}(\.\d{1,3}){3})$/

export interface SiteContext {
  /** Site hostname sent to the content API as `domain`, e.g. `eg.291.apps4all.vip`. */
  domain: string
  /** First hostname label, e.g. `eg`. Picks the MSISDN prefix and default language. */
  countryCode: string
  /** Second hostname label, e.g. `291`. Identifies the operator campaign. */
  gcid: string
}

function resolveSiteDomain(): string {
  const hostname = window.location.hostname
  const devSiteDomain = import.meta.env.VITE_DEV_SITE_DOMAIN
  if (LOCAL_HOSTNAME_PATTERN.test(hostname) && devSiteDomain) return devSiteDomain
  return hostname
}

export function getSiteContext(): SiteContext {
  const domain = resolveSiteDomain()
  const [countryCode = '', gcid = DEFAULT_GCID] = domain.split('.')
  return { domain, countryCode, gcid }
}
