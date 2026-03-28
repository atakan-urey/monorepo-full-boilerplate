'use client';

import React, { createContext, useMemo, useState, useCallback } from 'react';

import type { AppSettings } from '@boilerplate/types';

import { useObjectCookie } from '../hooks/useObjectCookie';

export interface UpdateSettingsOptions {
  /** If false, changes are NOT persisted to cookie (used by updatePageSettings). Default: true */
  updateCookie?: boolean;
}

export interface SettingsContextType {
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>, options?: UpdateSettingsOptions) => void;
  resetSettings: () => void;
  /**
   * Temporarily override settings for the current page.
   * Changes are NOT saved to cookie and revert when the returned cleanup function is called.
   *
   * @example
   * useEffect(() => {
   *   return updatePageSettings({ layout: 'horizontal' });
   * }, []);
   */
  updatePageSettings: (partial: Partial<AppSettings>) => () => void;
  isSettingsChanged: boolean;
}

export interface SettingsProviderProps {
  children: React.ReactNode;
  /** Cookie name for persisting settings */
  cookieName?: string;
  /** Initial settings from server cookie (pass from SSR layout) */
  serverSettings?: AppSettings | null;
  /** Default settings when no cookie exists */
  defaultSettings: AppSettings;
}

export const SettingsContext = createContext<SettingsContextType | null>(null);

export function SettingsProvider({
  children,
  cookieName = 'app-settings',
  serverSettings,
  defaultSettings,
}: SettingsProviderProps) {
  const initialSettings =
    serverSettings && Object.keys(serverSettings).length > 0 ? serverSettings : defaultSettings;

  const [settingsCookie, updateSettingsCookie] = useObjectCookie<AppSettings>(
    cookieName,
    initialSettings,
  );

  const [settingsState, setSettingsState] = useState<AppSettings>(() => {
    return Object.keys(settingsCookie).length > 0 ? settingsCookie : initialSettings;
  });

  const updateSettings = useCallback(
    (partial: Partial<AppSettings>, options?: UpdateSettingsOptions) => {
      const { updateCookie = true } = options || {};

      setSettingsState((prev) => {
        const next = { ...prev, ...partial };
        if (updateCookie) updateSettingsCookie(next);
        return next;
      });
    },
    [updateSettingsCookie],
  );

  const updatePageSettings = useCallback(
    (partial: Partial<AppSettings>): (() => void) => {
      updateSettings(partial, { updateCookie: false });

      // Return cleanup that restores cookie-persisted settings
      return () => updateSettings(settingsCookie, { updateCookie: false });
    },
    [updateSettings, settingsCookie],
  );

  const resetSettings = useCallback(() => {
    updateSettings(defaultSettings);
  }, [updateSettings, defaultSettings]);

  const isSettingsChanged = useMemo(
    () => JSON.stringify(defaultSettings) !== JSON.stringify(settingsState),
    [defaultSettings, settingsState],
  );

  const value = useMemo<SettingsContextType>(
    () => ({
      settings: settingsState,
      updateSettings,
      resetSettings,
      updatePageSettings,
      isSettingsChanged,
    }),
    [settingsState, updateSettings, resetSettings, updatePageSettings, isSettingsChanged],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
