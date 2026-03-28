'use client';

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { createI18nConfig, SUPPORTED_LOCALES, DEFAULT_LOCALE } from '@boilerplate/i18n';
import type { SupportedLocale } from '@boilerplate/i18n';

export const locales = SUPPORTED_LOCALES;
export const defaultLocale = DEFAULT_LOCALE;

export function isValidLocale(locale: string): locale is SupportedLocale {
  return locales.includes(locale as SupportedLocale);
}

// Initialize i18next with shared resources
if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init(
    createI18nConfig({
      defaultLanguage: DEFAULT_LOCALE,
      namespaces: ['common', 'auth', 'errors', 'validation', 'navigation', 'home', 'language'],
      extraResources: {
        tr: {
          home: {
            welcome: 'Hoş geldiniz',
            title: 'Uygulamam',
            subtitle: 'TypeScript ve Tailwind CSS ile modern Next.js boilerplate',
          },
          language: {
            switchTo: 'Dil değiştir',
            current: 'Türkçe',
          },
        },
        en: {
          home: {
            welcome: 'Welcome to',
            title: 'My App',
            subtitle: 'A modern Next.js boilerplate with TypeScript and Tailwind CSS',
          },
          language: {
            switchTo: 'Switch language',
            current: 'English',
          },
        },
      },
    }),
  );
}

export { i18n };
