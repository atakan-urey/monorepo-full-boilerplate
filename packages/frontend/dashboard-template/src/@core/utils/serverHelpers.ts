// Next Imports
import { cookies } from 'next/headers'

// Third-party Imports
import 'server-only'

// Type Imports
import type { AppSettings } from '@boilerplate/types'

import { parseSettingsFromCookie, parseModeFromCookie, resolveServerMode } from '@boilerplate/shared-frontend/server'

import type { SystemMode } from '@core/types'

// Shared Imports

// Config Imports
import themeConfig from '@configs/themeConfig'

const getCookieString = async (): Promise<string> => {
  const cookieStore = await cookies()

  return cookieStore
    .getAll()
    .map(c => `${c.name}=${c.value}`)
    .join('; ')
}

export const getSettingsFromCookie = async (): Promise<AppSettings | null> => {
  const raw = await getCookieString()

  return parseSettingsFromCookie(raw, themeConfig.settingsCookieName)
}

export const getMode = async () => {
  const raw = await getCookieString()

  return parseModeFromCookie(raw, themeConfig.settingsCookieName, themeConfig.mode)
}

export const getSystemMode = async (): Promise<SystemMode> => {
  const raw = await getCookieString()

  return resolveServerMode(raw, themeConfig.settingsCookieName, themeConfig.mode)
}

export const getServerMode = async () => getSystemMode()

export const getSkin = async () => {
  const settings = await getSettingsFromCookie()

  return settings?.skin || 'default'
}
