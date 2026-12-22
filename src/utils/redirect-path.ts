/** Accepts only in-app paths (`/…`), never protocol-relative (`//evil.com`) or absolute URLs. */
export function toSafeRedirectPath(redirectQuery: unknown): string | null {
  if (typeof redirectQuery !== 'string') return null
  if (
    !redirectQuery.startsWith('/') ||
    redirectQuery.startsWith('//') ||
    redirectQuery.includes('\\')
  )
    return null
  return redirectQuery
}
