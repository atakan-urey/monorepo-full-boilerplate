'use client'

// React Imports
import { useEffect } from 'react'

// MUI Imports
import { useColorScheme } from '@mui/material'

// Shared Imports
import { useMediaQuery, cookies } from '@boilerplate/shared-frontend'

// Hook Imports
import { useSettings } from '@core/hooks/useSettings'

const useLayoutInit = (_colorSchemeFallback: 'light' | 'dark') => {
  // Hooks
  const { settings } = useSettings()
  const { setMode } = useColorScheme()
  const isDark = useMediaQuery('(prefers-color-scheme: dark)')

  useEffect(() => {
    const appMode = isDark ? 'dark' : 'light'

    cookies.set('colorPref', appMode, 365)

    if (settings.mode === 'system') {
      // We need to change the mode in settings context to apply the mode change to MUI components
      setMode(appMode)
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDark])

  // This hook does not return anything as it is only used to initialize color preference cookie and settings context on first load
}

export default useLayoutInit
