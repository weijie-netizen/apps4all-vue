import { useObjectUrl } from '@vueuse/core'
import { storeToRefs } from 'pinia'
import { nextTick, onScopeDispose, shallowRef, toValue } from 'vue'
import type { MaybeRefOrGetter, Ref, ShallowRef } from 'vue'
import { getContentDetail, getContentFile } from '@/services/content.api'
import { isRequestCancelled } from '@/services/http'
import { useLocaleStore } from '@/stores/locale.store'
import type { ContentDetail } from '@/types/content'

/** File extensions for the file types wallpapers and videos come in. */
const FILE_EXTENSIONS: Partial<Record<string, string>> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/bmp': 'bmp',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'video/x-matroska': 'mkv',
  'video/3gpp': '3gp'
}
const FILE_EXTENSION_IN_URL = /\.(jpe?g|png|webp|gif|avif|bmp|mp4|webm|mov|mkv|3gp)(?:$|[?#])/i

export type ContentFileKind = 'wallpaper' | 'video'

const FALLBACK_FILE_NAMES: Record<ContentFileKind, string> = {
  wallpaper: 'wallpaper',
  video: 'video'
}
const FALLBACK_FILE_EXTENSIONS: Record<ContentFileKind, string> = { wallpaper: 'jpg', video: 'mp4' }

export interface ContentFileToDownload {
  id: string
  title: string
  kind: ContentFileKind
  /** The file when already known (the dialog has it); otherwise looked up on click. */
  fileUrl: string | null
  /** Used when the file can't be found, e.g. a wallpaper's list thumbnail. */
  fallbackFileUrl: string | null
}

export interface ContentFileDownload {
  isDownloading: Ref<boolean>
  /** True when the file couldn't be saved directly; the UI then offers to open it instead. */
  hasDownloadFailed: Ref<boolean>
  savedFileUrl: Readonly<ShallowRef<string | undefined>>
  savedFileName: Ref<string>
  /** Resolves to true when the file was handed to the browser to save. */
  downloadContentFile: () => Promise<boolean>
}

function toFileName(contentFile: ContentFileToDownload, fileType: string, fileUrl: string): string {
  const baseName =
    contentFile.title
      .trim()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase() || FALLBACK_FILE_NAMES[contentFile.kind]
  const extensionFromUrl = FILE_EXTENSION_IN_URL.exec(fileUrl)?.[1]?.toLowerCase()
  const fileExtension =
    FILE_EXTENSIONS[fileType] ?? extensionFromUrl ?? FALLBACK_FILE_EXTENSIONS[contentFile.kind]
  return `${baseName}.${fileExtension === 'jpeg' ? 'jpg' : fileExtension}`
}

function pickFileUrl(contentDetail: ContentDetail, kind: ContentFileKind): string | null {
  if (kind === 'wallpaper') return contentDetail.wallpaperImageUrl
  return contentDetail.videoUrl ?? (contentDetail.downloadUrl || null)
}

/**
 * Saves a wallpaper or video to the device as a file (jpg, png, mp4…, whatever the server sends):
 * fetches the file, then clicks a hidden `<a download>` pointing at it. A plain `download` link
 * doesn't work here, because browsers ignore `download` for files on another server.
 */
export function useContentFileDownload(
  contentFile: MaybeRefOrGetter<ContentFileToDownload>,
  downloadLink: Readonly<ShallowRef<HTMLAnchorElement | null>>
): ContentFileDownload {
  const { language } = storeToRefs(useLocaleStore())

  const isDownloading = shallowRef(false)
  const hasDownloadFailed = shallowRef(false)
  const savedFile = shallowRef<Blob | null>(null)
  const savedFileName = shallowRef('')
  const savedFileUrl = useObjectUrl(savedFile)
  let downloadAbortController: AbortController | null = null

  /** The file: known already, or from the detail endpoint, else the fallback. */
  async function resolveFileUrl(contentFileToDownload: ContentFileToDownload): Promise<string> {
    if (contentFileToDownload.fileUrl) return contentFileToDownload.fileUrl
    let detailFileUrl: string | null = null
    try {
      const contentDetail = await getContentDetail(contentFileToDownload.id, language.value)
      detailFileUrl = contentDetail ? pickFileUrl(contentDetail, contentFileToDownload.kind) : null
    } catch {
      detailFileUrl = null
    }
    const resolvedFileUrl = detailFileUrl ?? contentFileToDownload.fallbackFileUrl
    if (!resolvedFileUrl) throw new Error('No file to download')
    return resolvedFileUrl
  }

  async function downloadContentFile(): Promise<boolean> {
    if (isDownloading.value) return false
    isDownloading.value = true
    hasDownloadFailed.value = false
    downloadAbortController = new AbortController()
    try {
      const contentFileToDownload = toValue(contentFile)
      const fileUrl = await resolveFileUrl(contentFileToDownload)
      const fileBlob = await getContentFile(fileUrl, downloadAbortController.signal)
      savedFileName.value = toFileName(contentFileToDownload, fileBlob.type, fileUrl)
      savedFile.value = fileBlob
      // Wait for the hidden link to pick up the new file URL and name before clicking it.
      await nextTick()
      downloadLink.value?.click()
      return true
    } catch (error) {
      if (!isRequestCancelled(error)) hasDownloadFailed.value = true
      return false
    } finally {
      isDownloading.value = false
      downloadAbortController = null
    }
  }

  onScopeDispose(() => downloadAbortController?.abort())

  return { isDownloading, hasDownloadFailed, savedFileUrl, savedFileName, downloadContentFile }
}
