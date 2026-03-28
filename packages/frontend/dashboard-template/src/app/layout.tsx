// MUI Imports
import InitColorSchemeScript from '@mui/material/InitColorSchemeScript'

// Third-party Imports
import 'react-perfect-scrollbar/dist/css/styles.css'

// Type Imports
import type { ChildrenType } from '@core/types'

// Config Imports
import themeConfig from '@configs/themeConfig'

// Util Imports
import { getSystemMode } from '@core/utils/serverHelpers'

// Style Imports
import '@/app/globals.css'

// Generated Icon CSS Imports
import '@assets/iconify-icons/generated-icons.css'

export const metadata = {
  title: 'Admin Dashboard',
  description: 'Admin Dashboard Template - A highly customizable admin dashboard built with MUI and Next.js.'
}

// Must match ThemeProvider's modeStorageKey so InitColorSchemeScript can read the stored mode
const modeStorageKey = `${themeConfig.templateName.toLowerCase().split(' ').join('-')}-mui-template-mode`

const RootLayout = async (props: ChildrenType) => {
  const { children } = props

  // Type guard to ensure lang is a valid Locale

  // Vars

  const systemMode = await getSystemMode()
  const direction = 'ltr'

  return (
    <html id='__next' lang='en' dir={direction} suppressHydrationWarning>
      <body className='flex is-full min-bs-full flex-auto flex-col'>
        <InitColorSchemeScript attribute='data' defaultMode={systemMode} modeStorageKey={modeStorageKey} />
        {children}
      </body>
    </html>
  )
}

export default RootLayout
