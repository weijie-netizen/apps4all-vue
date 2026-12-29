import { LANGUAGE_CODE } from '@/types/locale'
import type { LanguageCode, LanguageOption } from '@/types/locale'

export const DEFAULT_LANGUAGE: LanguageCode = LANGUAGE_CODE.English

export const LANGUAGES: LanguageOption[] = [
  { code: LANGUAGE_CODE.English, nativeName: 'English', isRtl: false, htmlLang: 'en' },
  { code: LANGUAGE_CODE.Malay, nativeName: 'Bahasa Malaysia', isRtl: false, htmlLang: 'ms' },
  { code: LANGUAGE_CODE.Arabic, nativeName: 'العربية', isRtl: true, htmlLang: 'ar' },
  { code: LANGUAGE_CODE.Bulgarian, nativeName: 'Български', isRtl: false, htmlLang: 'bg' },
  { code: LANGUAGE_CODE.Czech, nativeName: 'Čeština', isRtl: false, htmlLang: 'cs' },
  { code: LANGUAGE_CODE.Dutch, nativeName: 'Nederlands', isRtl: false, htmlLang: 'nl' },
  { code: LANGUAGE_CODE.Finnish, nativeName: 'Suomi', isRtl: false, htmlLang: 'fi' },
  { code: LANGUAGE_CODE.French, nativeName: 'Français', isRtl: false, htmlLang: 'fr' },
  { code: LANGUAGE_CODE.Georgian, nativeName: 'ქართული', isRtl: false, htmlLang: 'ka' },
  { code: LANGUAGE_CODE.Greek, nativeName: 'Ελληνικά', isRtl: false, htmlLang: 'el' },
  { code: LANGUAGE_CODE.Indonesian, nativeName: 'Bahasa Indonesia', isRtl: false, htmlLang: 'id' },
  { code: LANGUAGE_CODE.Norwegian, nativeName: 'Norsk', isRtl: false, htmlLang: 'no' },
  { code: LANGUAGE_CODE.Polish, nativeName: 'Polski', isRtl: false, htmlLang: 'pl' },
  { code: LANGUAGE_CODE.Romanian, nativeName: 'Română', isRtl: false, htmlLang: 'ro' },
  { code: LANGUAGE_CODE.Spanish, nativeName: 'Español', isRtl: false, htmlLang: 'es' },
  { code: LANGUAGE_CODE.Swedish, nativeName: 'Svenska', isRtl: false, htmlLang: 'sv' }
]

/** Browser language prefix → portal language. Order matters: the last match wins, as on the old site. */
const BROWSER_LANGUAGE_PREFIXES: [prefix: string, language: LanguageCode][] = [
  ['bg', LANGUAGE_CODE.Bulgarian],
  ['fi', LANGUAGE_CODE.Finnish],
  ['el', LANGUAGE_CODE.Greek],
  ['ar', LANGUAGE_CODE.Arabic],
  ['id', LANGUAGE_CODE.Indonesian],
  ['in', LANGUAGE_CODE.Indonesian],
  ['no', LANGUAGE_CODE.Norwegian],
  ['nb', LANGUAGE_CODE.Norwegian],
  ['nn', LANGUAGE_CODE.Norwegian],
  ['ro', LANGUAGE_CODE.Romanian],
  ['cs', LANGUAGE_CODE.Czech],
  ['ms', LANGUAGE_CODE.Malay],
  ['sv', LANGUAGE_CODE.Swedish],
  ['pl', LANGUAGE_CODE.Polish],
  ['nl', LANGUAGE_CODE.Dutch],
  ['fr', LANGUAGE_CODE.French],
  ['es', LANGUAGE_CODE.Spanish],
  ['ka', LANGUAGE_CODE.Georgian]
]

/** Site country code → language that always wins over the browser setting. */
const COUNTRY_LANGUAGES: Partial<Record<string, LanguageCode>> = {
  iq: LANGUAGE_CODE.Arabic,
  pl: LANGUAGE_CODE.Polish
}

export function isLanguageCode(value: string): value is LanguageCode {
  return LANGUAGES.some((language) => language.code === value)
}

export function findLanguage(code: LanguageCode): LanguageOption | undefined {
  return LANGUAGES.find((language) => language.code === code)
}

export function detectDefaultLanguage(browserLanguage: string, countryCode: string): LanguageCode {
  const countryLanguage = COUNTRY_LANGUAGES[countryCode]
  if (countryLanguage) return countryLanguage

  let detectedLanguage = DEFAULT_LANGUAGE
  const normalizedBrowserLanguage = browserLanguage.toLowerCase()
  for (const [prefix, language] of BROWSER_LANGUAGE_PREFIXES) {
    if (normalizedBrowserLanguage.startsWith(prefix)) detectedLanguage = language
  }
  return detectedLanguage
}
