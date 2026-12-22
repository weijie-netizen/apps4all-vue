import { onMounted, shallowRef } from 'vue'
import type { Ref } from 'vue'
import { getCountryPrefixes } from '@/services/country.api'
import { getSiteContext } from '@/utils/site-context'

export interface MsisdnPrefix {
  /** Dialling prefix for this site's country, e.g. `20`; empty until loaded or when unknown. */
  msisdnPrefix: Ref<string>
}

export function useMsisdnPrefix(): MsisdnPrefix {
  const msisdnPrefix = shallowRef('')

  onMounted(async () => {
    try {
      const countryPrefixes = await getCountryPrefixes()
      msisdnPrefix.value = countryPrefixes[getSiteContext().countryCode]?.prefix ?? ''
    } catch {
      // The prefix is a convenience; the user can still type the full number.
      msisdnPrefix.value = ''
    }
  })

  return { msisdnPrefix }
}
