import { useTitle } from '@vueuse/core'
import { toValue } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import { PAGE_TITLE_TEMPLATE } from '@/utils/page-title'

/**
 * Sets the browser tab's title for the current view, with the app name added ("Apps4all · Home").
 * Only views call it (routing.md → Page titles). Pass a getter for a title that changes, e.g. one
 * that is translated or comes from the API.
 */
export function usePageTitle(pageTitle: MaybeRefOrGetter<string>): void {
  useTitle(() => toValue(pageTitle), { titleTemplate: PAGE_TITLE_TEMPLATE })
}
