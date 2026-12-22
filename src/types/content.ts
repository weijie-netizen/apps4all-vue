/** Envelope returned by every content API endpoint (`data` is missing when a search has no hits). */
export interface ContentApiResponseDto<TItem> {
  data?: TItem[]
}

/** JSON string from the API: `{ "english": { "title": "Game" }, "malay": { "title": "…" } }`. */
export type TranslatedTitlesJson = string

export type TranslatedTitles = Partial<Record<string, { title?: string }>>

export interface ContentItemDto {
  id?: number | string
  content_id?: number | string
  rating?: number | string | null
  thumbnail_url?: string | null
  /** Full-size picture; `thumbnail_url` is a small copy of it. Not sent by every list endpoint. */
  cover_img?: string | null
  cont_name_english?: string | null
  subcategory?: string | null
  /** Not sent by every list endpoint. */
  subcategory_translate?: TranslatedTitlesJson | null
  /** Not sent by every list endpoint. */
  category?: string | null
  /** The category's English name on lists that mix categories, e.g. Popular ("Wallpaper"). */
  parent_category?: string | null
  /** File fields, as on the detail endpoint; not sent by every list endpoint. */
  content_type?: string | null
  content_detail?: string | null
  file_url?: string | null
  raw_file_url?: string | null
}

export interface ContentItem {
  id: string
  title: string
  iconUrl: string
  /** Full-size picture, shown as a game's preview; empty when the list didn't send one. */
  coverImageUrl: string
  rating: string
  /** English category name (Game, Video, Wallpaper…); empty when unknown. */
  category: string
  /** English subcategory name; empty when the API didn't send one. */
  subcategory: string
  subcategoryTitles: TranslatedTitles
  isHtml5Game: boolean
  isWallpaper: boolean
  isVideo: boolean
  /** Video to play, when the list sent it: a file or a YouTube page. Null otherwise. */
  videoUrl: string | null
  /** In the Game category (or an HTML5 game): opens in the full-screen game player. */
  isGame: boolean
  /** Game page to play, when the list sent it. Null otherwise. */
  gameUrl: string | null
}

/** Which screen a wallpaper is made for; each has its own page in the menu. */
export const WALLPAPER_FORMAT = { Mobile: 'mobile', Desktop: 'desktop' } as const

export type WallpaperFormat = (typeof WALLPAPER_FORMAT)[keyof typeof WALLPAPER_FORMAT]

export interface ContentDetailDto {
  id?: number | string
  content_detail?: string | null
  content_type?: string | null
  subcategory?: string | null
  subcategory_translate?: TranslatedTitlesJson | null
  category?: string | null
  file_url?: string | null
  raw_file_url?: string | null
  rating?: number | string | null
  cont_name_english?: string | null
  desc_english?: string | null
  /** The description in other languages: `desc_malay`, `desc_arabic`… (named after the language). */
  [descriptionInLanguage: `desc_${string}`]: string | null | undefined
  thumbnail_url?: string | null
  /** Full-size picture; `thumbnail_url` is a small copy of it. */
  cover_img?: string | null
}

export interface ContentDetail {
  id: string
  title: string
  description: string
  iconUrl: string
  /** Full-size picture, shown as a game's preview; empty when the API didn't send one. */
  coverImageUrl: string
  rating: string
  /** English category name (Game, Video, Wallpaper…), translated when shown; empty when unknown. */
  category: string
  /** English subcategory name, shown as a label under the dialog's title; empty when unknown. */
  subcategory: string
  subcategoryTitles: TranslatedTitles
  downloadUrl: string
  /** Set when the content is an MP4 video to play inline. */
  videoUrl: string | null
  isHtml5Game: boolean
  /** In the Game category (or an HTML5 game): plays from `downloadUrl` in the game player. */
  isGame: boolean
  isWallpaper: boolean
  /** Full-size image shown as the wallpaper preview; null for other content. */
  wallpaperImageUrl: string | null
  /** From the Videos category; `videoUrl` is set when the API sent the file to play. */
  isVideo: boolean
}

/**
 * The site's categories, by the English name the API knows them by, which is also their route slug
 * (/category/Game). Their names on screen come from the locale files, translated when shown.
 */
export const CATEGORY_SLUG = { Game: 'Game', Video: 'Video', Wallpaper: 'Wallpaper' } as const

export type CategorySlug = (typeof CATEGORY_SLUG)[keyof typeof CATEGORY_SLUG]

export interface SubcategoryDto {
  subcategory_translate?: TranslatedTitlesJson | null
}

export interface Subcategory {
  /** English title, used as the API's `subcategory` parameter. */
  slug: string
  titles: TranslatedTitles
}

export interface CategoryOverview {
  subcategories: Subcategory[]
}

export interface ContentNotificationDto {
  id?: number | string
  thumbnail_url?: string | null
  content_name?: string | null
  subcategory?: string | null
  subcategory_translate?: TranslatedTitlesJson | null
}

export interface ContentNotification {
  id: string
  title: string
  iconUrl: string
  subcategoryTitles: TranslatedTitles
}

export const SEARCH_RESULT_KIND = {
  Game: 'game',
  Video: 'video',
  Wallpaper: 'wallpaper',
  Other: 'other'
} as const

export type SearchResultKind = (typeof SEARCH_RESULT_KIND)[keyof typeof SEARCH_RESULT_KIND]

/** One row in the search panel: a search hit or a trending suggestion. */
export interface SearchResult {
  id: string
  title: string
  /** Empty when the API sent no thumbnail; the row then shows the kind's icon. */
  thumbnailUrl: string
  kind: SearchResultKind
}

export interface DomainSettingsDto {
  domain?: string
  is_unsub?: number | string
}

export interface DomainSettings {
  domain: string
  allowsUnsubscribe: boolean
}
