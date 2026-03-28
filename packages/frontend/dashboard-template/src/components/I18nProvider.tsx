'use client'

// Third-party Imports
import { I18nextProvider } from 'react-i18next'

// Config Imports
import { i18n } from '@/i18n/config'

// Type Imports
import type { ChildrenType } from '@core/types'

const I18nProvider = (props: ChildrenType) => {
  const { children } = props

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>
}

export default I18nProvider
