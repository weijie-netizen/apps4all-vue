export const LANGUAGE_CODE = {
  English: 'english',
  Malay: 'malay',
  Arabic: 'arabic',
  Bulgarian: 'bulgarian',
  Czech: 'czech',
  Dutch: 'dutch',
  Finnish: 'finnish',
  French: 'french',
  Georgian: 'georgian',
  Greek: 'greek',
  Indonesian: 'indonesian',
  Norwegian: 'norwegian',
  Polish: 'polish',
  Romanian: 'romanian',
  Spanish: 'spanish',
  Swedish: 'swedish'
} as const

export type LanguageCode = (typeof LANGUAGE_CODE)[keyof typeof LANGUAGE_CODE]

export interface LanguageOption {
  code: LanguageCode
  /** Name of the language in that language. */
  nativeName: string
  isRtl: boolean
  /** Language tag for `<html lang>` (BCP 47), e.g. `ar`, `el`. */
  htmlLang: string
}
