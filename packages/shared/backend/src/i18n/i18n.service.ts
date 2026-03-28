/**
 * Backend i18n Service
 *
 * Provides localization for API responses, error messages, and validation.
 * Uses shared translation resources from @boilerplate/i18n as the single
 * source of truth. Optionally supports i18next-fs-backend for additional
 * translations loaded from disk.
 *
 * @example
 * ```typescript
 * import { i18nService } from '@boilerplate/shared-backend';
 *
 * // Initialize on app startup (uses shared resources automatically)
 * await i18nService.init();
 *
 * // Translate
 * const message = i18nService.t('errors.notFound', 'tr', { resource: 'User' });
 * // → "User bulunamadı"
 * ```
 */

import i18next, { TFunction, i18n as I18nInstance } from 'i18next';
import {
  type SupportedLocale,
  type ErrorCode,
  type I18nConfig,
  DEFAULT_LOCALE,
  FALLBACK_LOCALE,
  isLocaleSupported,
} from '@boilerplate/types';
import { createI18nConfig } from '@boilerplate/i18n';
import type { CreateI18nConfigOptions } from '@boilerplate/i18n';

/**
 * Backend i18n configuration options
 */
export interface BackendI18nConfig extends Partial<I18nConfig> {
  /**
   * Custom path to locales directory for additional translations.
   * When provided, translations from this directory are loaded ON TOP
   * of the shared resources from @boilerplate/i18n.
   */
  localesPath?: string;
  /** Enable debug logging */
  debug?: boolean;
  /**
   * Extra resources to merge on top of shared translations.
   * Use this for backend-specific translations that don't belong in shared.
   */
  extraResources?: CreateI18nConfigOptions['extraResources'];
}

/**
 * I18n Service for backend localization
 */
class I18nService {
  private i18n: I18nInstance | null = null;
  private initialized = false;
  // Store config for getConfig() method and future use
  private storedConfig: BackendI18nConfig = {};

  /**
   * Initialize i18n service
   * Call this once during application startup
   */
  async init(config?: BackendI18nConfig): Promise<void> {
    if (this.initialized) {
      return;
    }

    this.storedConfig = config || {};

    const namespaces = config?.namespaces || ['common', 'errors', 'validation'];
    const defaultNamespace = config?.defaultNamespace || 'common';

    // Build config from shared resources
    const sharedConfig = createI18nConfig({
      defaultLanguage: config?.defaultLocale || DEFAULT_LOCALE,
      fallbackLanguage: config?.fallbackLocale || FALLBACK_LOCALE,
      namespaces,
      defaultNS: defaultNamespace,
      debug: config?.debug || false,
      ...(config?.extraResources ? { extraResources: config.extraResources } : {}),
    });

    // If localesPath is provided, also use fs-backend for additional translations
    if (config?.localesPath) {
      const path = await import('path');
      const Backend = (await import('i18next-fs-backend')).default;

      await i18next.use(Backend).init({
        ...sharedConfig,
        backend: {
          loadPath: path.join(config.localesPath, '{{lng}}', '{{ns}}.json'),
        },
        // Bundled resources from createI18nConfig are used as initial resources
        // fs-backend can add/override with file-based translations
        partialBundledLanguages: true,
      });
    } else {
      // Use only bundled shared resources (no file-system dependency)
      await i18next.init(sharedConfig);
    }

    this.i18n = i18next;
    this.initialized = true;
  }

  /**
   * Check if service is initialized
   */
  isInitialized(): boolean {
    return this.initialized;
  }

  /**
   * Get translation function for a specific locale
   */
  getT(locale?: SupportedLocale): TFunction {
    if (!this.i18n) {
      throw new Error('i18n service not initialized. Call init() first.');
    }
    return this.i18n.getFixedT(locale || DEFAULT_LOCALE);
  }

  /**
   * Translate a key with optional interpolation
   *
   * @param key - Translation key (e.g., 'errors.notFound')
   * @param locale - Target locale
   * @param options - Interpolation values
   */
  t(key: string, locale?: SupportedLocale, options?: Record<string, unknown>): string {
    if (!this.i18n) {
      // Return key if not initialized (fallback)
      return key;
    }

    const t = this.getT(locale);
    return t(key, options as Record<string, string>);
  }

  /**
   * Get localized error message by error code
   *
   * @param errorCode - Standard error code from ErrorCode type
   * @param locale - Target locale
   * @param params - Interpolation parameters
   */
  getErrorMessage(
    errorCode: ErrorCode,
    locale?: SupportedLocale,
    params?: Record<string, unknown>,
  ): string {
    return this.t(`errors.${errorCode}`, locale, params);
  }

  /**
   * Get localized validation message
   *
   * @param key - Validation key (e.g., 'required', 'string.min')
   * @param locale - Target locale
   * @param params - Interpolation parameters
   */
  getValidationMessage(
    key: string,
    locale?: SupportedLocale,
    params?: Record<string, unknown>,
  ): string {
    return this.t(`validation.${key}`, locale, params);
  }

  /**
   * Check if a translation key exists
   */
  exists(key: string, locale?: SupportedLocale): boolean {
    if (!this.i18n) {
      return false;
    }
    return this.i18n.exists(key, locale ? { lng: locale } : undefined);
  }

  /**
   * Get stored configuration
   */
  getConfig(): BackendI18nConfig {
    return this.storedConfig;
  }

  /**
   * Get current language
   */
  getCurrentLanguage(): SupportedLocale {
    if (!this.i18n) {
      return DEFAULT_LOCALE;
    }
    const lang = this.i18n.language;
    return isLocaleSupported(lang) ? lang : DEFAULT_LOCALE;
  }

  /**
   * Change current language
   */
  async changeLanguage(locale: SupportedLocale): Promise<void> {
    if (!this.i18n) {
      throw new Error('i18n service not initialized');
    }
    await this.i18n.changeLanguage(locale);
  }

  /**
   * Get all loaded namespaces
   */
  getLoadedNamespaces(): string[] {
    if (!this.i18n) {
      return [];
    }
    return this.i18n.options.ns as string[];
  }

  /**
   * Get the underlying i18next instance
   * Use with caution - prefer using service methods
   */
  getInstance(): I18nInstance | null {
    return this.i18n;
  }
}

// Singleton instance
export const i18nService = new I18nService();

// Export class for testing/custom instances
export { I18nService };
