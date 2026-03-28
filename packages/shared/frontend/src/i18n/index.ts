'use client';

// ── Re-export everything from @boilerplate/i18n ──────────────────────────
export {
  sharedResources,
  sharedNamespaces,
  createI18nConfig,
  SUPPORTED_LOCALES,
  DEFAULT_LOCALE,
  FALLBACK_LOCALE,
  LOCALE_NATIVE_NAMES,
  LOCALE_NAMES,
  DEFAULT_NAMESPACE,
  DEFAULT_I18N_CONFIG,
  isLocaleSupported,
  getLocaleOrFallback,
} from '@boilerplate/i18n';

export type {
  SharedTranslationResources,
  CreateI18nConfigOptions,
  SupportedLocale,
  TranslationNamespace,
  ErrorCode,
  LocalizedApiError,
  LocalizedApiResponse,
  I18nConfig,
  LocaleDetectionSource,
  LocaleDetectionResult,
} from '@boilerplate/i18n';

// ── React-specific hooks ─────────────────────────────────────────────────
export { useAppTranslation } from './useAppTranslation';
