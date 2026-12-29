import { createI18n } from 'vue-i18n'
import { DEFAULT_LANGUAGE } from '@/utils/language'
import english from './english.json'
import type { LanguageCode } from '@/types/locale'

type LocaleMessages = typeof english

/** Keyed by every language, so any of them can be switched to once its file has loaded. */
const builtInMessages: Partial<Record<LanguageCode, LocaleMessages>> = { english }

/**
 * The app's translations, from the JSON files in this folder (one per language, flat key → text).
 * English is built in; every other language is a separate file, loaded when it's first picked.
 */
export const i18n = createI18n({
  legacy: false,
  locale: DEFAULT_LANGUAGE,
  fallbackLocale: DEFAULT_LANGUAGE,
  messages: builtInMessages,
  // A key missing from a language is normal: the caller's own English text is shown instead.
  missingWarn: false,
  fallbackWarn: false
})

const LOCALE_FILE_LOADERS = import.meta.glob<LocaleMessages>(['./*.json', '!./english.json'], {
  import: 'default'
})

/**
 * Loads `language`'s file once, without showing it, so the caller can check that the language is
 * still wanted when the download finishes. Rejects when the file can't be downloaded; a later call
 * tries again.
 */
export async function loadLocaleMessages(language: LanguageCode): Promise<void> {
  if (i18n.global.availableLocales.includes(language)) return
  const loadLocaleFile = LOCALE_FILE_LOADERS[`./${language}.json`]
  if (loadLocaleFile) i18n.global.setLocaleMessage(language, await loadLocaleFile())
}

/** Shows the app in `language`, whose file `loadLocaleMessages` has loaded. */
export function showLocale(language: LanguageCode): void {
  i18n.global.locale.value = language
}
