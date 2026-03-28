'use client';

import { useEffect, useRef } from 'react';

import type { AppSettings } from '@boilerplate/types';

import { useSettings } from './useSettings';

/**
 * Temporarily override app settings for the current page.
 * Settings revert automatically when the component unmounts.
 *
 * @example
 * function FullWidthPage() {
 *   usePageSettings({ contentWidth: 'wide', layout: 'horizontal' });
 *   return <div>...</div>;
 * }
 */
export function usePageSettings(overrides: Partial<AppSettings>): void {
  const { updatePageSettings } = useSettings();
  const overridesRef = useRef(overrides);
  const updateRef = useRef(updatePageSettings);
  overridesRef.current = overrides;
  updateRef.current = updatePageSettings;

  useEffect(() => {
    return updateRef.current(overridesRef.current);
  }, []);
}
