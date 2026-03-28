// ── Resources ─────────────────────────────────────────────────────────────
export { sharedResources, sharedNamespaces } from './resources';
export type { SharedTranslationResources } from './resources';

// ── Config ────────────────────────────────────────────────────────────────
export { createI18nConfig } from './config';
export type { CreateI18nConfigOptions } from './config';

// ── Re-exports from @boilerplate/types ────────────────────────────────────
export {
  SUPPORTED_LOCALES,
  DEFAULT_LOCALE,
  FALLBACK_LOCALE,
  LOCALE_NATIVE_NAMES,
  LOCALE_NAMES,
  DEFAULT_NAMESPACE,
  DEFAULT_I18N_CONFIG,
  isLocaleSupported,
  getLocaleOrFallback,
} from '@boilerplate/types';

export type {
  SupportedLocale,
  TranslationNamespace,
  ErrorCode,
  LocalizedApiError,
  LocalizedApiResponse,
  I18nConfig,
  LocaleDetectionSource,
  LocaleDetectionResult,
} from '@boilerplate/types';
