import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { createI18nConfig, DEFAULT_LOCALE } from '@boilerplate/i18n';

// Initialize i18next with shared resources from @boilerplate/i18n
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
            subtitle: 'TypeScript ve Tailwind CSS ile modern React Vite boilerplate',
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
            subtitle: 'A modern React Vite boilerplate with TypeScript and Tailwind CSS',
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
export default i18n;
