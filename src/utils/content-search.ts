import { resolveSubcategoryTitle } from '@/utils/subcategory-title'
import { LANGUAGE_CODE } from '@/types/locale'
import type { ContentItem } from '@/types/content'

/** How well an item matches: lower ranks show first. */
const MATCH_RANK = {
  TitleStart: 0,
  TitleWordStart: 1,
  Title: 2,
  Subcategory: 3
} as const

type MatchRank = (typeof MATCH_RANK)[keyof typeof MATCH_RANK]

/** Lower-cased, accents removed, runs of spaces and punctuation collapsed to one space. */
export function normalizeSearchText(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, ' ')
    .trim()
}

/**
 * The items whose name (or, failing that, subcategory in any language) contains every word of
 * the query, best matches first: names starting with the query, then names with a word starting
 * with it, then names containing it anywhere, then subcategory matches. Ties keep the list order.
 */
export function searchContentItems(
  contentItems: ContentItem[],
  searchQuery: string,
  translateSubcategory: (contentItem: ContentItem) => string
): ContentItem[] {
  const queryText = normalizeSearchText(searchQuery)
  if (queryText === '') return []
  const queryWords = queryText.split(' ')
  const rankedItems: { contentItem: ContentItem; matchRank: MatchRank }[] = []
  for (const contentItem of contentItems) {
    const matchRank = rankContentItem(contentItem, queryText, queryWords, translateSubcategory)
    if (matchRank !== null) rankedItems.push({ contentItem, matchRank })
  }
  return rankedItems
    .sort((first, second) => first.matchRank - second.matchRank)
    .map(({ contentItem }) => contentItem)
}

function rankContentItem(
  contentItem: ContentItem,
  queryText: string,
  queryWords: string[],
  translateSubcategory: (contentItem: ContentItem) => string
): MatchRank | null {
  const titleText = normalizeSearchText(contentItem.title)
  if (queryWords.every((queryWord) => titleText.includes(queryWord))) {
    if (titleText.startsWith(queryText)) return MATCH_RANK.TitleStart
    if (` ${titleText}`.includes(` ${queryText}`)) return MATCH_RANK.TitleWordStart
    return MATCH_RANK.Title
  }
  // The name the user sees (from the locale files, e.g. Sports Wallpaper → Sukan), plus the API's
  // name in every language.
  const subcategoryNames = Object.values(LANGUAGE_CODE).map((language) =>
    resolveSubcategoryTitle(contentItem.subcategoryTitles, language, contentItem.subcategory)
  )
  const subcategoryText = normalizeSearchText(
    [contentItem.subcategory, translateSubcategory(contentItem), ...subcategoryNames].join(' ')
  )
  if (queryWords.every((queryWord) => subcategoryText.includes(queryWord))) {
    return MATCH_RANK.Subcategory
  }
  return null
}
