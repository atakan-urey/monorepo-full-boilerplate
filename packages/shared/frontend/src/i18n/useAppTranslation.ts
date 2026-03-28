'use client';

import { useTranslation } from 'react-i18next';
import type { UseTranslationOptions } from 'react-i18next';
import type { TranslationNamespace } from '@boilerplate/types';

/**
 * Typed wrapper around `useTranslation` from react-i18next.
 *
 * Provides the same API but with namespace type safety from
 * `@boilerplate/types`. Falls back to the `'common'` namespace.
 *
 * @example
 * ```tsx
 * function LoginForm() {
 *   const { t } = useAppTranslation('auth');
 *   return <button>{t('login')}</button>;
 * }
 * ```
 *
 * @example Multiple namespaces
 * ```tsx
 * function ErrorPage() {
 *   const { t } = useAppTranslation(['errors', 'common']);
 *   return (
 *     <div>
 *       <h1>{t('errors:pageNotFound')}</h1>
 *       <button>{t('common:back')}</button>
 *     </div>
 *   );
 * }
 * ```
 */
export function useAppTranslation(
  ns?: TranslationNamespace | TranslationNamespace[],
  options?: UseTranslationOptions<undefined>,
) {
  return useTranslation(ns, options);
}
