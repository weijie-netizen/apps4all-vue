import { useLocalStorage, useTextDirection } from '@vueuse/core'
import { defineStore } from 'pinia'
import { computed, shallowRef, watch } from 'vue'
import { i18n, loadLocaleMessages, showLocale } from '@/locales'
import {
  DEFAULT_LANGUAGE,
  detectDefaultLanguage,
  findLanguage,
  isLanguageCode,
  LANGUAGES
} from '@/utils/language'
import { getSiteContext } from '@/utils/site-context'
import { resolveSubcategoryTitle, toSubcategoryTranslationKey } from '@/utils/subcategory-title'
import type { TranslatedTitles } from '@/types/content'
import type { LanguageCode, LanguageOption } from '@/types/locale'

type TranslationsLoadResult = 'shown' | 'failed' | 'superseded'

export const useLocaleStore = defineStore('locale', () => {
  const storedLanguage = useLocalStorage<string>(
    'pt_language',
    detectDefaultLanguage(navigator.language, getSiteContext().countryCode)
  )
  const isLoadingTranslations = shallowRef(false)
  /**
   * The language the text is actually in: English (built in) until the chosen language's file has
   * loaded, and the previous language while a newer choice is still downloading or after it failed.
   */
  const shownLanguage = shallowRef<LanguageCode>(DEFAULT_LANGUAGE)
  const textDirection = useTextDirection()
  /** Numbers each language load, so only the latest choice is shown when downloads finish out of order. */
  let latestTranslationsRequestId = 0

  /** The chosen language, saved for the next visit. */
  const language = computed<LanguageCode>(() =>
    isLanguageCode(storedLanguage.value) ? storedLanguage.value : DEFAULT_LANGUAGE
  )
  const isRtl = computed(() => findLanguage(shownLanguage.value)?.isRtl ?? false)
  /** Every language with a file in `src/locales`, so the menu offers all of them. */
  const offeredLanguages = computed<LanguageOption[]>(() => LANGUAGES)
  const currentLanguageName = computed(() => findLanguage(language.value)?.nativeName ?? '')
  /**
   * The privacy policy's HTML, from the `privacy_policy` key of the current language's file
   * (English until that file has loaded, or when it has no policy). Read raw with `tm`, not `t`:
   * it's HTML for `BaseSafeHtml`, not a message with placeholders.
   */
  const privacyPolicy = computed(() => {
    const policyHtml = i18n.global.tm('privacy_policy')
    return typeof policyHtml === 'string' ? policyHtml : ''
  })

  watch(isRtl, (isRightToLeft) => (textDirection.value = isRightToLeft ? 'rtl' : 'ltr'), {
    immediate: true
  })
  // <html lang> follows the text on screen, for screen readers, hyphenation and browser translation.
  // VueUse has no helper for it (useTextDirection above sets `dir` on the same element).
  watch(
    shownLanguage,
    (nextShownLanguage) => {
      document.documentElement.lang = findLanguage(nextShownLanguage)?.htmlLang ?? 'en'
    },
    { immediate: true }
  )

  /**
   * Text for `key` in the current language (from `src/locales`), or `fallbackText` until (or
   * unless) it is translated. `{name}` placeholders in either are filled from `placeholderValues`.
   */
  function t(
    key: string,
    fallbackText: string,
    placeholderValues: Record<string, string> = {}
  ): string {
    if (i18n.global.te(key)) return i18n.global.t(key, placeholderValues)
    return Object.entries(placeholderValues).reduce(
      (filledText, [placeholderName, placeholderValue]) =>
        filledText.replaceAll(`{${placeholderName}}`, placeholderValue),
      fallbackText
    )
  }

  /**
   * A subcategory's name in the current language: from the locale files, or for a subcategory
   * they don't name yet, the API's own translation (`apiTitles`), else its English name.
   */
  function translateSubcategory(subcategorySlug: string, apiTitles: TranslatedTitles): string {
    return t(
      toSubcategoryTranslationKey(subcategorySlug),
      resolveSubcategoryTitle(apiTitles, language.value, subcategorySlug)
    )
  }

  /**
   * Loads the chosen language's file and shows it. Until then, or if it fails, the text stays in
   * the language already shown. `superseded`: a newer choice started meanwhile, which wins.
   */
  async function loadTranslations(): Promise<TranslationsLoadResult> {
    const requestedLanguage = language.value
    latestTranslationsRequestId += 1
    const requestId = latestTranslationsRequestId
    isLoadingTranslations.value = true
    try {
      await loadLocaleMessages(requestedLanguage)
      if (requestId !== latestTranslationsRequestId) return 'superseded'
      showLocale(requestedLanguage)
      shownLanguage.value = requestedLanguage
      return 'shown'
    } catch {
      return requestId === latestTranslationsRequestId ? 'failed' : 'superseded'
    } finally {
      if (requestId === latestTranslationsRequestId) isLoadingTranslations.value = false
    }
  }

  async function setLanguage(nextLanguage: LanguageCode): Promise<void> {
    // Compared with the language on screen too, so a language whose file failed can be picked again.
    if (nextLanguage === language.value && nextLanguage === shownLanguage.value) return
    storedLanguage.value = nextLanguage
    const loadResult = await loadTranslations()
    // Its file didn't download: go back to the language on screen, so the menu matches the text.
    if (loadResult === 'failed') storedLanguage.value = shownLanguage.value
  }

  return {
    storedLanguage,
    shownLanguage,
    isLoadingTranslations,
    language,
    isRtl,
    offeredLanguages,
    currentLanguageName,
    t,
    translateSubcategory,
    loadTranslations,
    privacyPolicy,
    setLanguage
  }
})
