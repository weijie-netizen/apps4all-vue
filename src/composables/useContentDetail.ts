import { storeToRefs } from 'pinia'
import { shallowRef, toValue, watch } from 'vue'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { getContentDetail } from '@/services/content.api'
import { toErrorMessage } from '@/services/http'
import { useContentPreviewsStore } from '@/stores/content-previews.store'
import { useLocaleStore } from '@/stores/locale.store'
import type { ContentDetail, ContentItem } from '@/types/content'

export interface ContentDetailState {
  contentDetail: Ref<ContentDetail | null>
  isLoading: Ref<boolean>
  errorMessage: Ref<string | null>
}

/** What the dialog can show from the list card alone: no description, and the card's picture. */
function toContentDetailFromCard(contentItem: ContentItem): ContentDetail {
  return {
    id: contentItem.id,
    title: contentItem.title,
    description: '',
    iconUrl: contentItem.iconUrl,
    coverImageUrl: contentItem.coverImageUrl,
    rating: contentItem.rating,
    category: contentItem.category,
    subcategory: contentItem.subcategory,
    subcategoryTitles: contentItem.subcategoryTitles,
    // An HTML5 game plays from its download link.
    downloadUrl: contentItem.gameUrl ?? '',
    videoUrl: contentItem.videoUrl,
    isHtml5Game: contentItem.isHtml5Game,
    isGame: contentItem.isGame,
    isWallpaper: contentItem.isWallpaper,
    wallpaperImageUrl: contentItem.isWallpaper ? contentItem.iconUrl : null,
    isVideo: contentItem.isVideo
  }
}

export function useContentDetail(contentId: MaybeRefOrGetter<string>): ContentDetailState {
  const localeStore = useLocaleStore()
  const contentPreviewsStore = useContentPreviewsStore()
  const { language } = storeToRefs(localeStore)

  const contentDetail = shallowRef<ContentDetail | null>(null)
  const isLoading = shallowRef(false)
  const errorMessage = shallowRef<string | null>(null)
  let latestRequestId = 0

  /** The card the user tapped to open this dialog, if any. */
  function findCardDetail(): ContentDetail | null {
    const cardContentItem = contentPreviewsStore.findContentItem(toValue(contentId))
    return cardContentItem ? toContentDetailFromCard(cardContentItem) : null
  }

  /** A video or game whose detail has nothing to play borrows the link from its list card. */
  function withCardMediaUrls(fetchedDetail: ContentDetail): ContentDetail {
    const cardContentItem = contentPreviewsStore.findContentItem(toValue(contentId))
    if (!cardContentItem) return fetchedDetail
    if (fetchedDetail.isVideo && !fetchedDetail.videoUrl && cardContentItem.videoUrl) {
      return { ...fetchedDetail, videoUrl: cardContentItem.videoUrl }
    }
    if (fetchedDetail.isGame && !fetchedDetail.downloadUrl && cardContentItem.gameUrl) {
      return { ...fetchedDetail, downloadUrl: cardContentItem.gameUrl }
    }
    return fetchedDetail
  }

  async function loadContentDetail(): Promise<void> {
    const requestId = ++latestRequestId
    isLoading.value = true
    errorMessage.value = null
    try {
      const fetchedDetail = await getContentDetail(toValue(contentId), language.value)
      if (requestId !== latestRequestId) return
      // Some ids (seen with wallpapers) come back empty; show what the card showed instead.
      contentDetail.value = fetchedDetail ? withCardMediaUrls(fetchedDetail) : findCardDetail()
      if (!contentDetail.value) {
        errorMessage.value = localeStore.t('content_unavailable', 'This content is not available.')
      }
    } catch (error) {
      if (requestId !== latestRequestId) return
      contentDetail.value = findCardDetail()
      if (!contentDetail.value) errorMessage.value = toErrorMessage(error)
    } finally {
      if (requestId === latestRequestId) isLoading.value = false
    }
  }

  watch([() => toValue(contentId), language], () => void loadContentDetail(), { immediate: true })

  return { contentDetail, isLoading, errorMessage }
}
