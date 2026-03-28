/**
 * i18n (Internationalization) Types
 *
 * Shared across Backend, Frontend, and Mobile
 * Default language: Turkish (tr)
 *
 * @example Adding a new language:
 * 1. Add to SupportedLocale type
 * 2. Add to SUPPORTED_LOCALES array
 * 3. Add native name to LOCALE_NATIVE_NAMES
 * 4. Create translation files in each package
 */

// ============================================
// Supported Locales
// ============================================

/**
 * Supported locale codes
 * Add new languages here
 */
export type SupportedLocale = 'tr' | 'en';

/**
 * Array of all supported locales
 * Used for validation and iteration
 */
export const SUPPORTED_LOCALES: readonly SupportedLocale[] = ['tr', 'en'] as const;

/**
 * Default locale - Turkish
 */
export const DEFAULT_LOCALE: SupportedLocale = 'tr';

/**
 * Fallback locale when translation not found
 */
export const FALLBACK_LOCALE: SupportedLocale = 'tr';

/**
 * Native names for each locale (displayed in language switcher)
 */
export const LOCALE_NATIVE_NAMES: Record<SupportedLocale, string> = {
  tr: 'Türkçe',
  en: 'English',
};

/**
 * Locale display names in English (for admin/debug)
 */
export const LOCALE_NAMES: Record<SupportedLocale, string> = {
  tr: 'Turkish',
  en: 'English',
};

// ============================================
// Translation Namespaces
// ============================================

/**
 * Standard translation namespaces
 * Projects can add custom namespaces as needed
 */
export type TranslationNamespace =
  | 'common'
  | 'auth'
  | 'errors'
  | 'validation'
  | 'navigation'
  | 'settings'
  | 'notifications';

/**
 * Default namespace for translations
 */
export const DEFAULT_NAMESPACE: TranslationNamespace = 'common';

// ============================================
// Error Codes (for Backend API Errors)
// ============================================

/**
 * Standardized error codes for API responses
 * Maps to translation keys: errors.{code}
 */
export type ErrorCode =
  // Authentication errors
  | 'unauthorized'
  | 'forbidden'
  | 'invalidToken'
  | 'tokenExpired'
  | 'tokenRequired'
  | 'noTokenProvided'
  | 'invalidCredentials'
  | 'accountLocked'
  | 'accountDeactivated'
  | 'emailNotVerified'
  | 'mfaRequired'
  | 'mfaVerificationRequired'
  | 'mfaInvalidToken'
  | 'mfaVerificationFailed'
  | 'sessionExpired'
  | 'sessionInvalid'
  | 'deviceMismatch'
  | 'accessDenied'
  | 'authFailed'
  | 'adminNotFound'
  | 'configError'
  // Resource errors
  | 'notFound'
  | 'routeNotFound'
  | 'conflict'
  | 'alreadyExists'
  // Validation errors
  | 'validationFailed'
  | 'required'
  | 'invalidFormat'
  | 'tooShort'
  | 'tooLong'
  | 'invalidEmail'
  | 'weakPassword'
  // Rate limiting
  | 'rateLimitExceeded'
  | 'rateLimitLogin'
  | 'rateLimitRegister'
  | 'rateLimitPasswordReset'
  | 'rateLimitOtp'
  | 'rateLimitVerification'
  | 'rateLimitGeneral'
  | 'rateLimitSensitive'
  | 'tooManyAttempts'
  // Server errors
  | 'serverError'
  | 'serviceUnavailable'
  | 'timeout';

// ============================================
// API Error Response with i18n
// ============================================

/**
 * Localized API error response
 * Contains both localized message and message key for client-side override
 */
export interface LocalizedApiError {
  /** Localized error message (ready to display) */
  message: string;
  /** Error code key for client-side translation override */
  messageKey: ErrorCode;
  /** HTTP status code */
  statusCode: number;
  /** HTTP status text */
  status: string;
  /** Additional error details (field errors, etc.) */
  details?: Record<string, unknown>;
  /** Interpolation values used in the message */
  interpolation?: Record<string, string | number>;
}

/**
 * Standard API response with i18n support
 */
export interface LocalizedApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  messageKey?: string;
  error?: LocalizedApiError;
}

// ============================================
// i18n Configuration
// ============================================

/**
 * i18n configuration options
 */
export interface I18nConfig {
  /** Default locale for the application */
  defaultLocale: SupportedLocale;
  /** List of supported locales */
  supportedLocales: readonly SupportedLocale[];
  /** Fallback locale when translation is missing */
  fallbackLocale: SupportedLocale;
  /** Translation namespaces to load */
  namespaces: TranslationNamespace[];
  /** Default namespace */
  defaultNamespace: TranslationNamespace;
  /** Enable debug mode */
  debug?: boolean;
}

/**
 * Default i18n configuration
 */
export const DEFAULT_I18N_CONFIG: I18nConfig = {
  defaultLocale: 'tr',
  supportedLocales: SUPPORTED_LOCALES,
  fallbackLocale: 'tr',
  namespaces: ['common', 'auth', 'errors', 'validation'],
  defaultNamespace: 'common',
  debug: false,
};

// ============================================
// Locale Detection
// ============================================

/**
 * Sources for detecting user's preferred locale
 */
export type LocaleDetectionSource =
  | 'url' // URL path segment (frontend: /tr/page)
  | 'cookie' // Cookie (frontend)
  | 'header' // Accept-Language header (backend)
  | 'query' // Query parameter (?lang=tr)
  | 'device' // Device locale (mobile)
  | 'user-setting' // User preference from database
  | 'default'; // Fallback to default locale

/**
 * Locale detection result
 */
export interface LocaleDetectionResult {
  locale: SupportedLocale;
  source: LocaleDetectionSource;
}

// ============================================
// Helper Functions
// ============================================

/**
 * Check if a locale code is supported
 */
export const isLocaleSupported = (locale: string): locale is SupportedLocale => {
  return SUPPORTED_LOCALES.includes(locale as SupportedLocale);
};

/**
 * Get locale from string with fallback
 */
export const getLocaleOrFallback = (locale: string | undefined | null): SupportedLocale => {
  if (locale && isLocaleSupported(locale)) {
    return locale;
  }
  return FALLBACK_LOCALE;
};
