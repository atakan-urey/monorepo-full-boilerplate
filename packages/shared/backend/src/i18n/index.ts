/**
 * i18n Module
 *
 * Backend internationalization support for API responses,
 * error messages, and validation.
 *
 * @example
 * ```typescript
 * import { i18nService } from '@boilerplate/shared-backend/i18n';
 *
 * // Initialize on app startup
 * await i18nService.init();
 *
 * // Translate
 * const message = i18nService.t('common.success', 'tr');
 * ```
 */

export { i18nService, I18nService, type BackendI18nConfig } from './i18n.service';
