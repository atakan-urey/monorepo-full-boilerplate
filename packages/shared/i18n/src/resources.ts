import type { TranslationNamespace } from '@boilerplate/types';

// ── Turkish translations ──────────────────────────────────────────────────
import trCommon from './locales/tr/common.json';
import trAuth from './locales/tr/auth.json';
import trErrors from './locales/tr/errors.json';
import trValidation from './locales/tr/validation.json';
import trNavigation from './locales/tr/navigation.json';

// ── English translations ──────────────────────────────────────────────────
import enCommon from './locales/en/common.json';
import enAuth from './locales/en/auth.json';
import enErrors from './locales/en/errors.json';
import enValidation from './locales/en/validation.json';
import enNavigation from './locales/en/navigation.json';

/**
 * All shared translation resources bundled together.
 *
 * Structure: `{ locale: { namespace: translations } }`
 *
 * Used by all platforms (backend, frontend, mobile) as the single source
 * of truth for translations. Each platform can merge in extra resources
 * via `createI18nConfig({ extraResources })`.
 */
export const sharedResources = {
  tr: {
    common: trCommon,
    auth: trAuth,
    errors: trErrors,
    validation: trValidation,
    navigation: trNavigation,
  },
  en: {
    common: enCommon,
    auth: enAuth,
    errors: enErrors,
    validation: enValidation,
    navigation: enNavigation,
  },
} as const;

/**
 * All available namespace keys from the shared resources.
 */
export const sharedNamespaces: TranslationNamespace[] = [
  'common',
  'auth',
  'errors',
  'validation',
  'navigation',
];

/**
 * Type for translation resource structure per locale.
 */
export type SharedTranslationResources = typeof sharedResources.tr;
