'use client'

// React Imports
import type { ReactNode } from 'react'

// Shared Imports
import {
  SettingsProvider as SharedSettingsProvider,
  SettingsContext as SharedSettingsContext
} from '@boilerplate/shared-frontend'
import type { AppSettings } from '@boilerplate/types'

// Type Imports
import type { Mode } from '@core/types'

// Config Imports
import themeConfig from '@configs/themeConfig'
import primaryColorConfig from '@configs/primaryColorConfig'

// Backward-compatible Settings type (all fields optional)
export type Settings = Partial<AppSettings>

// UpdateSettingsOptions type
export type UpdateSettingsOptions = {
  updateCookie?: boolean
}

// Default settings derived from themeConfig
const defaultSettings: AppSettings = {
  mode: themeConfig.mode,
  skin: themeConfig.skin,
  semiDark: themeConfig.semiDark,
  layout: themeConfig.layout,
  navbarContentWidth: themeConfig.navbar.contentWidth,
  contentWidth: themeConfig.contentWidth,
  footerContentWidth: themeConfig.footer.contentWidth,
  primaryColor: primaryColorConfig[0].main,
  direction: 'ltr'
}

type Props = {
  children: ReactNode
  settingsCookie: Settings | null
  mode?: Mode
}

// Re-export context for useSettings
export { SharedSettingsContext as SettingsContext }

// Settings Provider (thin wrapper over shared SettingsProvider)
export const SettingsProvider = ({ children, settingsCookie, mode }: Props) => {
  const serverSettings: AppSettings | null = settingsCookie
    ? {
        ...defaultSettings,
        ...settingsCookie,
        mode: mode || settingsCookie.mode || themeConfig.mode
      }
    : null

  return (
    <SharedSettingsProvider
      cookieName={themeConfig.settingsCookieName}
      serverSettings={serverSettings}
      defaultSettings={defaultSettings}
    >
      {children}
    </SharedSettingsProvider>
  )
}
