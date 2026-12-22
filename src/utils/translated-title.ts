import type { TranslatedTitles } from '@/types/content'

/**
 * Picks the title in `language`, falling back to English, then to `fallbackTitle`. An empty title
 * counts as missing: the API sends `""` for some untranslated names.
 */
export function pickTranslatedTitle(
  titles: TranslatedTitles,
  language: string,
  fallbackTitle = ''
): string {
  return titles[language]?.title?.trim() || titles.english?.title?.trim() || fallbackTitle
}

/** Parses the API's JSON-encoded translation maps; bad or empty JSON yields no titles. */
export function parseTranslatedTitles(
  translatedTitlesJson: string | null | undefined
): TranslatedTitles {
  if (!translatedTitlesJson) return {}
  try {
    const parsedTitles: unknown = JSON.parse(translatedTitlesJson)
    return typeof parsedTitles === 'object' && parsedTitles !== null
      ? (parsedTitles as TranslatedTitles)
      : {}
  } catch {
    return {}
  }
}
