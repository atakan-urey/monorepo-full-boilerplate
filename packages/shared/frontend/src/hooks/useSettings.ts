'use client';

import { useContext } from 'react';

import type { SettingsContextType } from '../contexts/settings-context';
import { SettingsContext } from '../contexts/settings-context';

/**
 * Access the app-wide UI settings.
 * Must be used within a SettingsProvider.
 */
export function useSettings(): SettingsContextType {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
