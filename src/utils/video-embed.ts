/** YouTube video ids are 11 characters of letters, digits, `-` and `_`. */
const YOUTUBE_VIDEO_ID = /^[\w-]{11}$/
const YOUTUBE_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com']

function parseUrl(videoUrl: string): URL | null {
  try {
    return new URL(videoUrl)
  } catch {
    return null
  }
}

/**
 * The embeddable player URL for a YouTube link (watch, short, youtu.be or embed links), or null
 * when the link isn't a YouTube video. Uses the privacy-enhanced youtube-nocookie.com domain.
 */
export function toYouTubeEmbedUrl(videoUrl: string): string | null {
  const parsedUrl = parseUrl(videoUrl)
  if (!parsedUrl) return null

  let videoId: string | null = null
  if (parsedUrl.hostname === 'youtu.be') {
    videoId = parsedUrl.pathname.slice(1)
  } else if (YOUTUBE_HOSTS.includes(parsedUrl.hostname)) {
    const [firstSegment, secondSegment] = parsedUrl.pathname.split('/').filter(Boolean)
    videoId =
      firstSegment === 'watch'
        ? parsedUrl.searchParams.get('v')
        : firstSegment === 'shorts' || firstSegment === 'embed' || firstSegment === 'live'
          ? (secondSegment ?? null)
          : null
  }

  return videoId && YOUTUBE_VIDEO_ID.test(videoId)
    ? `https://www.youtube-nocookie.com/embed/${videoId}`
    : null
}
