import enGBRaw from './locales/en-GB.json'
import type { ClinicalContentBundle, SupportedLocale } from './types'

export const DEFAULT_LOCALE: SupportedLocale = 'en-GB'

/**
 * Registry of validated clinical content locales.
 * To add another language in future, add a clinically reviewed JSON file under
 * `src/content/locales/<bcp47>.json`, extend `SupportedLocale` in `types.ts`,
 * and register the bundle here.
 */
const localeRegistry: Record<SupportedLocale, ClinicalContentBundle> = {
  'en-GB': enGBRaw as unknown as ClinicalContentBundle,
}

export const SUPPORTED_LOCALES: readonly SupportedLocale[] = Object.keys(
  localeRegistry
) as SupportedLocale[]

export function getClinicalContent(
  locale: SupportedLocale = DEFAULT_LOCALE
): ClinicalContentBundle {
  return localeRegistry[locale] ?? localeRegistry[DEFAULT_LOCALE]
}

export { localeRegistry as clinicalContentRegistry }
export type * from './types'
