import { useLocalStorage, useTextDirection } from '@vueuse/core'
import { defineStore } from 'pinia'
import { computed, shallowRef, watch } from 'vue'
import { i18n, switchLocale } from '@/locales'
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

export const useLocaleStore = defineStore('locale', () => {
  const storedLanguage = useLocalStorage<string>(
    'pt_language',
    detectDefaultLanguage(navigator.language, getSiteContext().countryCode)
  )
  const isLoadingTranslations = shallowRef(false)
  const textDirection = useTextDirection()

  const language = computed<LanguageCode>(() =>
    isLanguageCode(storedLanguage.value) ? storedLanguage.value : DEFAULT_LANGUAGE
  )
  const isRtl = computed(() => findLanguage(language.value)?.isRtl ?? false)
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

  /** Loads the current language's locale file; until then the text shows in English. */
  async function loadTranslations(): Promise<void> {
    isLoadingTranslations.value = true
    try {
      await switchLocale(language.value)
    } catch {
      // The language's file didn't download: stay in English, which is built in.
      await switchLocale(DEFAULT_LANGUAGE)
    } finally {
      isLoadingTranslations.value = false
    }
  }

  async function setLanguage(nextLanguage: LanguageCode): Promise<void> {
    if (nextLanguage === language.value) return
    storedLanguage.value = nextLanguage
    await loadTranslations()
  }

  return {
    storedLanguage,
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
