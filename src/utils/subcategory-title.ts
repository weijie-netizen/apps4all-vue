import { pickTranslatedTitle } from '@/utils/translated-title'
import type { TranslatedTitles } from '@/types/content'

/**
 * The locale-file key for a subcategory, made from the English name the API uses:
 * "Cars/Racing" → `subcategory_cars_racing`. Each language names it in `src/locales/<language>.json`
 * (including the renames People → Artist and Sports Wallpaper → Sports).
 */
export function toSubcategoryTranslationKey(subcategorySlug: string): string {
  const keyName = subcategorySlug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
  return `subcategory_${keyName}`
}

/**
 * The API's own name for a subcategory in `language`, else its English name. Only used for
 * subcategories the locale files don't name yet (see `toSubcategoryTranslationKey`).
 */
export function resolveSubcategoryTitle(
  titles: TranslatedTitles,
  language: string,
  subcategorySlug: string
): string {
  return pickTranslatedTitle(titles, language, subcategorySlug)
}
