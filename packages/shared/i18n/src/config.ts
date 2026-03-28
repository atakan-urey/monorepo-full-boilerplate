import type { InitOptions, Resource } from 'i18next';
import type { SupportedLocale, TranslationNamespace } from '@boilerplate/types';

import { DEFAULT_LOCALE, FALLBACK_LOCALE, SUPPORTED_LOCALES } from '@boilerplate/types';

import { sharedResources, sharedNamespaces } from './resources';

/**
 * Options for creating a shared i18next configuration.
 */
export interface CreateI18nConfigOptions {
  /** Default language. Default: 'tr' */
  defaultLanguage?: SupportedLocale;
  /** Fallback language. Default: 'tr' */
  fallbackLanguage?: SupportedLocale;
  /** Namespaces to load. Accepts shared + template-specific namespaces. Default: all shared namespaces */
  namespaces?: (TranslationNamespace | string)[];
  /** Default namespace. Default: 'common' */
  defaultNS?: TranslationNamespace | string;
  /** Enable debug mode. Default: false */
  debug?: boolean;
  /**
   * Extra resources to merge on top of shared translations.
   * Use this for template-specific or platform-specific translations.
   *
   * @example
   * ```ts
   * extraResources: {
   *   tr: { dashboard: { title: 'Panel Başlığı' } },
   *   en: { dashboard: { title: 'Dashboard Title' } },
   * }
   * ```
   */
  extraResources?: Record<string, Record<string, Record<string, unknown>>>;
}

/**
 * Deep merge two objects. `override` takes priority over `base`.
 */
function deepMerge(
  base: Record<string, unknown>,
  override: Record<string, unknown>,
): Record<string, unknown> {
  const result = { ...base };

  for (const key of Object.keys(override)) {
    const baseVal = base[key];
    const overrideVal = override[key];

    if (
      baseVal &&
      overrideVal &&
      typeof baseVal === 'object' &&
      typeof overrideVal === 'object' &&
      !Array.isArray(baseVal) &&
      !Array.isArray(overrideVal)
    ) {
      result[key] = deepMerge(
        baseVal as Record<string, unknown>,
        overrideVal as Record<string, unknown>,
      );
    } else {
      result[key] = overrideVal;
    }
  }

  return result;
}

/**
 * Create an i18next-compatible InitOptions using shared translation resources.
 *
 * Works with all platforms:
 * - **Frontend:** `i18n.use(initReactI18next).init(createI18nConfig())`
 * - **Backend:** `i18n.init(createI18nConfig({ namespaces: ['common', 'errors'] }))`
 * - **Mobile:** `i18n.use(initReactI18next).init(createI18nConfig())`
 *
 * @example Basic usage
 * ```ts
 * import i18n from 'i18next';
 * import { initReactI18next } from 'react-i18next';
 * import { createI18nConfig } from '@boilerplate/i18n';
 *
 * i18n.use(initReactI18next).init(createI18nConfig());
 * ```
 *
 * @example With custom translations
 * ```ts
 * i18n.use(initReactI18next).init(createI18nConfig({
 *   defaultLanguage: 'en',
 *   extraResources: {
 *     tr: { home: { title: 'Benim Uygulamam' } },
 *     en: { home: { title: 'My App' } },
 *   },
 * }));
 * ```
 */
export function createI18nConfig(options?: CreateI18nConfigOptions): InitOptions {
  const {
    defaultLanguage = DEFAULT_LOCALE,
    fallbackLanguage = FALLBACK_LOCALE,
    namespaces = sharedNamespaces,
    defaultNS = 'common',
    debug = false,
    extraResources,
  } = options ?? {};

  // Build resources: shared + extra
  const resources: Resource = {};

  for (const locale of SUPPORTED_LOCALES) {
    const shared = sharedResources[locale] as Record<string, Record<string, unknown>> | undefined;

    if (shared) {
      resources[locale] = { ...shared };
    }

    // Merge extra resources if provided
    const extra = extraResources?.[locale];

    if (extra) {
      if (!resources[locale]) {
        resources[locale] = {};
      }

      const localeResources = resources[locale]!;

      for (const ns of Object.keys(extra)) {
        const existingNs = localeResources[ns];
        const extraNs = extra[ns];

        if (existingNs && extraNs) {
          localeResources[ns] = deepMerge(
            existingNs as Record<string, unknown>,
            extraNs as Record<string, unknown>,
          );
        } else if (extraNs) {
          localeResources[ns] = extraNs;
        }
      }
    }
  }

  return {
    lng: defaultLanguage,
    fallbackLng: fallbackLanguage,
    ns: namespaces,
    defaultNS,
    debug,
    resources,
    interpolation: {
      escapeValue: false,
    },
    supportedLngs: [...SUPPORTED_LOCALES],
  };
}
