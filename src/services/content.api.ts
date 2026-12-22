import { http } from '@/services/http'
import { getSiteContext } from '@/utils/site-context'
import { parseTranslatedTitles, pickTranslatedTitle } from '@/utils/translated-title'
import { CATEGORY_SLUG } from '@/types/content'
import type {
  CategoryOverview,
  ContentApiResponseDto,
  ContentDetail,
  ContentDetailDto,
  ContentItem,
  ContentItemDto,
  ContentNotification,
  ContentNotificationDto,
  DomainSettings,
  DomainSettingsDto,
  Subcategory,
  SubcategoryDto
} from '@/types/content'

export const HTML5_GAME_SUBCATEGORY = 'HTML5 Game'
const VIDEO_CONTENT_TYPE = 'video/mp4'
const URL_CONTENT_TYPE = 'application/url'
/** Wallpapers can be several megabytes and videos far more, so saving one gets much longer. */
const CONTENT_FILE_TIMEOUT_MS = 180_000
const EXCLUDED_NOTIFICATION_SUBCATEGORIES = ['Disney', 'Cartoon Network', 'Nickelodeon', 'Premium']

type QueryParams = Record<string, string | number | undefined>

function withContentApiParams(params: QueryParams): QueryParams {
  return {
    token: import.meta.env.VITE_CONTENT_API_TOKEN,
    domain: getSiteContext().domain,
    ...params
  }
}

function toIdString(rawId: number | string | undefined): string {
  return rawId === undefined ? '' : String(rawId)
}

function toRatingString(rawRating: number | string | null | undefined): string {
  return rawRating === null || rawRating === undefined ? '' : String(rawRating)
}

/** The API names the category "Wallpaper"; the plural is accepted too, as the catalog store does. */
function isWallpaperCategory(categoryName: string | null | undefined): boolean {
  const normalizedCategoryName = (categoryName ?? '').trim().toLowerCase()
  return normalizedCategoryName === 'wallpaper' || normalizedCategoryName === 'wallpapers'
}

function isVideoCategory(categoryName: string | null | undefined): boolean {
  const normalizedCategoryName = (categoryName ?? '').trim().toLowerCase()
  return normalizedCategoryName === 'video' || normalizedCategoryName === 'videos'
}

function isGameCategory(categoryName: string | null | undefined): boolean {
  const normalizedCategoryName = (categoryName ?? '').trim().toLowerCase()
  return normalizedCategoryName === 'game' || normalizedCategoryName === 'games'
}

/**
 * Where a video plays from: the file (`file_url`, else `raw_file_url`), or for link-type content
 * the page in `content_detail` (e.g. YouTube). Works on list and detail rows alike.
 */
function resolveVideoUrl(
  videoDto: Pick<ContentDetailDto, 'content_type' | 'content_detail' | 'file_url' | 'raw_file_url'>
): string | null {
  // `||`, not `??`: an empty string is a missing link too.
  if (videoDto.content_type === URL_CONTENT_TYPE) return videoDto.content_detail || null
  return videoDto.file_url || videoDto.raw_file_url || null
}

/** An HTML5 game's page: the link for link-type content, else its file (as the download link). */
function resolveGameUrl(
  gameDto: Pick<ContentDetailDto, 'content_type' | 'content_detail' | 'file_url' | 'raw_file_url'>
): string | null {
  // `||`, not `??`: an empty string is a missing link too.
  if (gameDto.content_type === URL_CONTENT_TYPE) return gameDto.content_detail || null
  return gameDto.raw_file_url || gameDto.file_url || null
}

function mapContentItemDtoToContentItem(
  contentItemDto: ContentItemDto,
  listCategorySlug: string
): ContentItem {
  // Lists of one category don't name it on each row; Popular mixes them and sends parent_category.
  const categoryName = (
    contentItemDto.parent_category ||
    contentItemDto.category ||
    listCategorySlug
  ).trim()
  const isVideo = isVideoCategory(categoryName)
  const isHtml5Game = contentItemDto.subcategory === HTML5_GAME_SUBCATEGORY
  const isGame = isHtml5Game || isGameCategory(categoryName)
  return {
    id: toIdString(contentItemDto.content_id ?? contentItemDto.id),
    title: contentItemDto.cont_name_english ?? '',
    iconUrl: contentItemDto.thumbnail_url ?? '',
    coverImageUrl: contentItemDto.cover_img?.trim() ?? '',
    rating: toRatingString(contentItemDto.rating),
    category: categoryName,
    subcategory: contentItemDto.subcategory?.trim() ?? '',
    subcategoryTitles: parseTranslatedTitles(contentItemDto.subcategory_translate),
    isHtml5Game,
    isWallpaper: isWallpaperCategory(categoryName),
    isVideo,
    videoUrl: isVideo ? resolveVideoUrl(contentItemDto) : null,
    isGame,
    gameUrl: isGame ? resolveGameUrl(contentItemDto) : null
  }
}

/** `listCategorySlug`: the category the list was fetched for, when the caller knows it. */
function mapContentItems(
  response: ContentApiResponseDto<ContentItemDto>,
  listCategorySlug = ''
): ContentItem[] {
  return (response.data ?? [])
    .map((contentItemDto) => mapContentItemDtoToContentItem(contentItemDto, listCategorySlug))
    .filter((contentItem) => contentItem.id !== '')
}

function resolveDownloadUrl(contentDetailDto: ContentDetailDto): string {
  if (contentDetailDto.content_type === URL_CONTENT_TYPE)
    return contentDetailDto.content_detail ?? ''
  if (contentDetailDto.category === CATEGORY_SLUG.Wallpaper) return contentDetailDto.file_url ?? ''
  return contentDetailDto.raw_file_url ?? contentDetailDto.file_url ?? ''
}

/** The description in `language`, else English. An empty translation counts as missing. */
function pickDescription(contentDetailDto: ContentDetailDto, language: string): string {
  return contentDetailDto[`desc_${language}`]?.trim() || contentDetailDto.desc_english?.trim() || ''
}

function mapContentDetailDtoToContentDetail(
  contentDetailDto: ContentDetailDto,
  language: string
): ContentDetail {
  const isVideo =
    contentDetailDto.content_type === VIDEO_CONTENT_TYPE ||
    isVideoCategory(contentDetailDto.category)
  const isWallpaper = isWallpaperCategory(contentDetailDto.category)
  // `||`, not `??`: an empty string is a missing image too.
  const wallpaperImageUrl = contentDetailDto.file_url || contentDetailDto.thumbnail_url || null
  return {
    id: toIdString(contentDetailDto.id),
    title: contentDetailDto.cont_name_english ?? '',
    description: pickDescription(contentDetailDto, language),
    iconUrl: contentDetailDto.thumbnail_url ?? '',
    coverImageUrl: contentDetailDto.cover_img?.trim() ?? '',
    rating: toRatingString(contentDetailDto.rating),
    category: contentDetailDto.category?.trim() ?? '',
    subcategory: contentDetailDto.subcategory?.trim() ?? '',
    subcategoryTitles: parseTranslatedTitles(contentDetailDto.subcategory_translate),
    downloadUrl: resolveDownloadUrl(contentDetailDto),
    videoUrl: isVideo ? resolveVideoUrl(contentDetailDto) : null,
    isHtml5Game: contentDetailDto.subcategory === HTML5_GAME_SUBCATEGORY,
    isGame:
      contentDetailDto.subcategory === HTML5_GAME_SUBCATEGORY ||
      isGameCategory(contentDetailDto.category),
    isWallpaper,
    wallpaperImageUrl: isWallpaper ? wallpaperImageUrl : null,
    isVideo
  }
}

function mapNotificationDtoToNotification(
  notificationDto: ContentNotificationDto
): ContentNotification {
  return {
    id: toIdString(notificationDto.id),
    title: notificationDto.content_name ?? '',
    iconUrl: notificationDto.thumbnail_url ?? '',
    subcategoryTitles: parseTranslatedTitles(notificationDto.subcategory_translate)
  }
}

/**
 * Hot picks of one category (`subcategory=1` asks the API for the featured ordering). Sent without
 * a language, so the list is the same whichever language the user picks.
 */
export async function getCategoryContents(
  categorySlug: string,
  limit: number,
  signal?: AbortSignal
): Promise<ContentItem[]> {
  const response = await http.get<ContentApiResponseDto<ContentItemDto>>(
    '/contents/newcontents_categories',
    {
      params: withContentApiParams({
        category: categorySlug,
        subcategory: 1,
        limit,
        offset: 0
      }),
      signal
    }
  )
  return mapContentItems(response, categorySlug)
}

/** Featured content from the given category, for the home page sections (no `subcategory=1` filter). */
export async function getCategoryHighlights(
  categorySlug: string,
  limit: number
): Promise<ContentItem[]> {
  const response = await http.get<ContentApiResponseDto<ContentItemDto>>(
    '/contents/newcontents_categories',
    { params: withContentApiParams({ category: categorySlug, limit, offset: 0 }) }
  )
  return mapContentItems(response, categorySlug)
}

export async function getPopularContents(limit: number): Promise<ContentItem[]> {
  const response = await http.get<ContentApiResponseDto<ContentItemDto>>(
    '/contents/newcontents_categories',
    { params: withContentApiParams({ category: '', subcategory: 1, limit, offset: 0 }) }
  )
  return mapContentItems(response)
}

/** Featured games for the home page. The site's games are in the Game category, not HTML5 Game. */
export function getGameHighlights(limit: number): Promise<ContentItem[]> {
  return getCategoryHighlights(CATEGORY_SLUG.Game, limit)
}

/**
 * A category's distinct subcategories (by English title). Sent without a language: the titles come
 * with every translation, and the app picks the user's language itself.
 */
export async function getCategoryOverview(
  categorySlug: string,
  signal?: AbortSignal
): Promise<CategoryOverview> {
  const response = await http.get<ContentApiResponseDto<SubcategoryDto>>('/newcontents', {
    params: withContentApiParams({ category: categorySlug, limit: 500, offset: 0 }),
    signal
  })
  const subcategoryDtos = response.data ?? []
  const subcategoriesBySlug = new Map<string, Subcategory>()
  for (const subcategoryDto of subcategoryDtos) {
    const titles = parseTranslatedTitles(subcategoryDto.subcategory_translate)
    const slug = pickTranslatedTitle(titles, 'english')
    if (slug !== '' && !subcategoriesBySlug.has(slug))
      subcategoriesBySlug.set(slug, { slug, titles })
  }
  return { subcategories: [...subcategoriesBySlug.values()] }
}

/**
 * The detail endpoint prints a PHP notice ("Undefined property: screenshot_json") as HTML before
 * its JSON, so the body isn't valid JSON. Read it as text and parse from where the JSON starts.
 */
function parseContentApiText<TItem>(responseText: string): ContentApiResponseDto<TItem> {
  const jsonStart = responseText.indexOf('{"')
  if (jsonStart === -1) return {}
  try {
    const parsedResponse: unknown = JSON.parse(responseText.slice(jsonStart))
    return typeof parsedResponse === 'object' && parsedResponse !== null
      ? (parsedResponse as ContentApiResponseDto<TItem>)
      : {}
  } catch {
    return {}
  }
}

export async function getContentDetail(
  contentId: string,
  language: string
): Promise<ContentDetail | null> {
  const responseText = await http.get<string>('/newcontents', {
    params: withContentApiParams({
      id: contentId,
      category: '',
      subcategory: '',
      limit: 100,
      offset: 0,
      lang: language
    }),
    responseType: 'text'
  })
  const response = parseContentApiText<ContentDetailDto>(responseText)
  const contentDetailDto = response.data?.[0]
  if (!contentDetailDto) return null
  return { ...mapContentDetailDtoToContentDetail(contentDetailDto, language), id: contentId }
}

/** Same path as CONTENT_FILE_RELAY_PATH in vite.config.ts; the live site's hosting relays it too. */
const CONTENT_FILE_RELAY_PATH = '/content-files'

/**
 * The file server (VITE_CONTENT_FILES_ORIGIN) doesn't allow cross-origin downloads, so its files
 * are fetched through this site's relay path instead: same file, but from this site's own origin.
 * Files on any other server are fetched directly.
 */
function toRelayedFileUrl(fileUrl: string): string {
  const contentFilesOrigin = import.meta.env.VITE_CONTENT_FILES_ORIGIN
  if (!contentFilesOrigin) return fileUrl
  try {
    const parsedFileUrl = new URL(fileUrl)
    if (parsedFileUrl.origin !== new URL(contentFilesOrigin).origin) return fileUrl
    return `${window.location.origin}${CONTENT_FILE_RELAY_PATH}${parsedFileUrl.pathname}${parsedFileUrl.search}`
  } catch {
    return fileUrl
  }
}

/** A wallpaper image or video file itself, so the browser can save it. */
export function getContentFile(fileUrl: string, signal?: AbortSignal): Promise<Blob> {
  return http.get<Blob>(toRelayedFileUrl(fileUrl), {
    responseType: 'blob',
    timeout: CONTENT_FILE_TIMEOUT_MS,
    signal
  })
}

export async function getNotifications(): Promise<ContentNotification[]> {
  const response = await http.get<ContentApiResponseDto<ContentNotificationDto>>(
    '/contents/newcontents_notification',
    { params: withContentApiParams({}) }
  )
  return (response.data ?? [])
    .filter(
      (notificationDto) =>
        !EXCLUDED_NOTIFICATION_SUBCATEGORIES.includes(notificationDto.subcategory ?? '')
    )
    .map(mapNotificationDtoToNotification)
    .filter((notification) => notification.id !== '')
}

/** Per-domain operator settings; `null` when this domain isn't listed. */
export async function getDomainSettings(domain: string): Promise<DomainSettings | null> {
  const response = await http.get<ContentApiResponseDto<DomainSettingsDto>>('/domain', {
    params: { token: import.meta.env.VITE_CONTENT_API_TOKEN }
  })
  const domainSettingsDto = (response.data ?? []).find(
    (candidateSettings) => candidateSettings.domain === domain
  )
  if (!domainSettingsDto) return null
  return { domain, allowsUnsubscribe: Number(domainSettingsDto.is_unsub) === 1 }
}
