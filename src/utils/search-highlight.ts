export interface HighlightSegment {
  /** Position of the segment in the original text; unique, so it works as a list key. */
  start: number
  text: string
  isMatch: boolean
}

/** Splits `text` into plain and matching parts so the parts that match `query` can be highlighted. */
export function splitByQuery(text: string, query: string): HighlightSegment[] {
  const needle = query.trim().toLowerCase()
  if (needle === '') return [{ start: 0, text, isMatch: false }]

  const haystack = text.toLowerCase()
  const segments: HighlightSegment[] = []
  let cursor = 0
  let matchIndex = haystack.indexOf(needle)
  while (matchIndex !== -1) {
    if (matchIndex > cursor) {
      segments.push({ start: cursor, text: text.slice(cursor, matchIndex), isMatch: false })
    }
    const matchEnd = matchIndex + needle.length
    segments.push({ start: matchIndex, text: text.slice(matchIndex, matchEnd), isMatch: true })
    cursor = matchEnd
    matchIndex = haystack.indexOf(needle, cursor)
  }
  if (cursor < text.length)
    segments.push({ start: cursor, text: text.slice(cursor), isMatch: false })
  return segments
}
