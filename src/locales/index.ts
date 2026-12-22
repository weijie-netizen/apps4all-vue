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

/** Loads `language`'s file (once) and switches the app to it. */
export async function switchLocale(language: LanguageCode): Promise<void> {
  if (!i18n.global.availableLocales.includes(language)) {
    const loadLocaleFile = LOCALE_FILE_LOADERS[`./${language}.json`]
    if (loadLocaleFile) i18n.global.setLocaleMessage(language, await loadLocaleFile())
  }
  i18n.global.locale.value = language
}
