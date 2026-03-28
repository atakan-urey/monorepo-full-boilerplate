/**
 * Mobile i18n Configuration
 *
 * Uses i18next with react-i18next for React Native/Expo apps.
 * Default language: Turkish (tr)
 *
 * @example
 * ```typescript
 * // In your app's root layout
 * import { initI18n } from '@boilerplate/shared-mobile';
 *
 * useEffect(() => {
 *   initI18n();
 * }, []);
 *
 * // In components
 * import { useTranslation } from 'react-i18next';
 * const { t } = useTranslation();
 * <Text>{t('common.loading')}</Text>
 * ```
 */

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  type SupportedLocale,
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  isLocaleSupported,
} from '@boilerplate/types';

const LANGUAGE_KEY = 'app_language';

/**
 * Default translations - Turkish (tr) and English (en)
 * Extend in your app with custom translations
 */
const resources = {
  tr: {
    translation: {
      common: {
        loading: 'Yükleniyor...',
        error: 'Bir hata oluştu',
        retry: 'Tekrar Dene',
        cancel: 'İptal',
        save: 'Kaydet',
        delete: 'Sil',
        edit: 'Düzenle',
        close: 'Kapat',
        back: 'Geri',
        next: 'İleri',
        done: 'Tamam',
        search: 'Ara',
        noResults: 'Sonuç bulunamadı',
        welcome: 'Hoş Geldiniz',
        getStarted: 'Başla',
        learnMore: 'Daha Fazla',
      },
      home: {
        subtitle: 'React Native ve NativeWind ile modern Expo şablonu',
      },
      auth: {
        login: 'Giriş Yap',
        logout: 'Çıkış Yap',
        register: 'Kayıt Ol',
        email: 'E-posta',
        password: 'Şifre',
        forgotPassword: 'Şifremi Unuttum',
        noAccount: 'Hesabınız yok mu?',
        hasAccount: 'Zaten hesabınız var mı?',
        createAccount: 'Hesap Oluştur',
      },
      errors: {
        unauthorized: 'Yetkilendirme gerekli',
        forbidden: 'Bu işlemi yapmaya yetkiniz yok',
        notFound: 'Bulunamadı',
        serverError: 'Sunucu hatası',
        networkError: 'Bağlantı hatası',
      },
      language: {
        switchTo: 'Dil Değiştir',
        current: 'Türkçe',
      },
    },
  },
  en: {
    translation: {
      common: {
        loading: 'Loading...',
        error: 'An error occurred',
        retry: 'Retry',
        cancel: 'Cancel',
        save: 'Save',
        delete: 'Delete',
        edit: 'Edit',
        close: 'Close',
        back: 'Back',
        next: 'Next',
        done: 'Done',
        search: 'Search',
        noResults: 'No results found',
        welcome: 'Welcome',
        getStarted: 'Get Started',
        learnMore: 'Learn More',
      },
      home: {
        subtitle: 'A modern Expo template with React Native and NativeWind',
      },
      auth: {
        login: 'Login',
        logout: 'Logout',
        register: 'Register',
        email: 'Email',
        password: 'Password',
        forgotPassword: 'Forgot Password?',
        noAccount: "Don't have an account?",
        hasAccount: 'Already have an account?',
        createAccount: 'Create Account',
      },
      errors: {
        unauthorized: 'Authentication required',
        forbidden: 'You do not have permission',
        notFound: 'Not found',
        serverError: 'Server error',
        networkError: 'Network error',
      },
      language: {
        switchTo: 'Switch Language',
        current: 'English',
      },
    },
  },
};

/**
 * Initialize i18n with Turkish as default
 *
 * @param customResources - Optional custom resources to merge with defaults
 */
export const initI18n = async (customResources?: typeof resources) => {
  // Get saved language from AsyncStorage
  let savedLanguage: SupportedLocale | null = null;
  try {
    const stored = await AsyncStorage.getItem(LANGUAGE_KEY);
    if (stored && isLocaleSupported(stored)) {
      savedLanguage = stored;
    }
  } catch {
    // AsyncStorage not available
  }

  // Get device language (only if supported)
  const deviceLangCode = Localization.getLocales()[0]?.languageCode;
  const deviceLanguage =
    deviceLangCode && isLocaleSupported(deviceLangCode) ? deviceLangCode : null;

  // Priority: saved > device > default (Turkish)
  const language = savedLanguage || deviceLanguage || DEFAULT_LOCALE;

  await i18n.use(initReactI18next).init({
    resources: customResources || resources,
    lng: language,
    fallbackLng: DEFAULT_LOCALE, // Turkish as fallback
    supportedLngs: [...SUPPORTED_LOCALES],
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  });

  return i18n;
};

/**
 * Change language and persist to AsyncStorage
 */
export const changeLanguage = async (language: SupportedLocale): Promise<void> => {
  await i18n.changeLanguage(language);
  try {
    await AsyncStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    // AsyncStorage not available
  }
};

/**
 * Get current language
 */
export const getCurrentLanguage = (): SupportedLocale => {
  const lang = i18n.language;
  return isLocaleSupported(lang) ? lang : DEFAULT_LOCALE;
};

/**
 * Check if a language is supported
 */
export const isSupportedLanguage = (lang: string): lang is SupportedLocale => {
  return isLocaleSupported(lang);
};

export { i18n, resources };
