// React Imports
import { useMemo } from 'react'

// MUI Imports
import { useColorScheme } from '@mui/material'

// Hook Imports
import { useSettings } from './useSettings'

/**
 * Returns the appropriate image variant based on current theme mode and skin.
 * Useful for logos, illustrations, and background images that differ between light/dark modes.
 */
export const useImageVariant = (
  imgLight: string,
  imgDark: string,
  imgLightBordered?: string,
  imgDarkBordered?: string
): string => {
  // Hooks
  const { settings } = useSettings()
  const { mode: muiMode, systemMode: muiSystemMode } = useColorScheme()

  return useMemo(() => {
    const currentMode = muiMode === 'system' ? muiSystemMode : muiMode

    const isBordered = settings?.skin === 'bordered'
    const isDarkMode = currentMode === 'dark'

    if (isBordered && imgLightBordered && imgDarkBordered) {
      return isDarkMode ? imgDarkBordered : imgLightBordered
    }

    return isDarkMode ? imgDark : imgLight
  }, [muiMode, muiSystemMode, settings?.skin, imgLight, imgDark, imgLightBordered, imgDarkBordered])
}
