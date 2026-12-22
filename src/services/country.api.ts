import { http } from '@/services/http'
import type { CountryPrefixes } from '@/types/country'

function assetUrl(path: string): string {
  return `${import.meta.env.VITE_ASSETS_BASE_URL}${path}`
}

export function getCountryPrefixes(): Promise<CountryPrefixes> {
  return http.get<CountryPrefixes>(assetUrl('/country_list.json'))
}
