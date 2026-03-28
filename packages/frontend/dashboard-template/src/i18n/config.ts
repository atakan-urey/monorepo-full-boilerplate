'use client'

import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { createI18nConfig, DEFAULT_LOCALE } from '@boilerplate/i18n'

// Initialize i18next with shared resources from @boilerplate/i18n
if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init(
    createI18nConfig({
      defaultLanguage: DEFAULT_LOCALE,
      namespaces: ['common', 'auth', 'errors', 'validation', 'navigation', 'dashboard', 'language'],
      extraResources: {
        tr: {
          dashboard: {
            title: 'Panel',
            welcome: 'Ho\u015f geldiniz'
          },
          language: {
            switchTo: 'Dil de\u011fi\u015ftir',
            current: 'T\u00fcrk\u00e7e'
          }
        },
        en: {
          dashboard: {
            title: 'Dashboard',
            welcome: 'Welcome'
          },
          language: {
            switchTo: 'Switch language',
            current: 'English'
          }
        }
      }
    })
  )
}

export { i18n }
