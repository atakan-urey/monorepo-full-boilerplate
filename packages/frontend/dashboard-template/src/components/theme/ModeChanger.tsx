// React Imports
import { useEffect } from 'react'

// MUI Imports
import { useColorScheme } from '@mui/material/styles'

// Shared Imports
import { useMediaQuery, cookies } from '@boilerplate/shared-frontend'

// Type Imports
import type { SystemMode } from '@core/types'

// Hook Imports
import { useSettings } from '@core/hooks/useSettings'

const ModeChanger = ({ systemMode: _systemMode }: { systemMode: SystemMode }) => {
  // Hooks
  const { setMode } = useColorScheme()
  const { settings } = useSettings()
  const isDark = useMediaQuery('(prefers-color-scheme: dark)')

  // Sync colorPref cookie so SSR can resolve the correct mode on next request
  useEffect(() => {
    const appMode = isDark ? 'dark' : 'light'

    cookies.set('colorPref', appMode, 365)
  }, [isDark])

  useEffect(() => {
    if (settings.mode) {
      if (settings.mode === 'system') {
        setMode(isDark ? 'dark' : 'light')
      } else {
        setMode(settings.mode)
      }
    }
  }, [settings.mode, isDark, setMode])

  return null
}

export default ModeChanger
