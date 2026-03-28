/**
 * Mobile i18n Tests
 *
 * Tests mobile i18n utilities and resources.
 */

import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from '@boilerplate/types';

// Mock expo-localization before imports
jest.mock('expo-localization', () => ({
  getLocales: jest.fn(() => [{ languageCode: 'en' }]),
}));

// Mock AsyncStorage
const mockAsyncStorage: Record<string, string> = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn((key: string) => Promise.resolve(mockAsyncStorage[key] || null)),
  setItem: jest.fn((key: string, value: string) => {
    mockAsyncStorage[key] = value;
    return Promise.resolve();
  }),
  removeItem: jest.fn((key: string) => {
    delete mockAsyncStorage[key];
    return Promise.resolve();
  }),
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  initReactI18next: {
    type: '3rdParty',
    init: jest.fn(),
  },
}));

import * as Localization from 'expo-localization';
import { getCurrentLanguage, isSupportedLanguage, resources } from '../lib/i18n';

// Helper to reset module state
function clearAsyncStorageMock() {
  Object.keys(mockAsyncStorage).forEach((key) => delete mockAsyncStorage[key]);
  jest.clearAllMocks();
}

describe('Mobile i18n', () => {
  beforeEach(() => {
    clearAsyncStorageMock();
    // Reset Localization mock to default
    (Localization.getLocales as jest.Mock).mockReturnValue([{ languageCode: 'en' }]);
  });

  describe('resources', () => {
    it('should have Turkish translations', () => {
      expect(resources.tr).toBeDefined();
      expect(resources.tr.translation).toBeDefined();
      expect(resources.tr.translation.common).toBeDefined();
      expect(resources.tr.translation.auth).toBeDefined();
      expect(resources.tr.translation.errors).toBeDefined();
    });

    it('should have English translations', () => {
      expect(resources.en).toBeDefined();
      expect(resources.en.translation).toBeDefined();
      expect(resources.en.translation.common).toBeDefined();
      expect(resources.en.translation.auth).toBeDefined();
      expect(resources.en.translation.errors).toBeDefined();
    });

    it('should have matching keys in both languages', () => {
      const trKeys = Object.keys(resources.tr.translation.common);
      const enKeys = Object.keys(resources.en.translation.common);
      expect(trKeys.sort()).toEqual(enKeys.sort());
    });

    it('should have correct Turkish common translations', () => {
      expect(resources.tr.translation.common.loading).toBe('Yükleniyor...');
      expect(resources.tr.translation.common.save).toBe('Kaydet');
      expect(resources.tr.translation.common.cancel).toBe('İptal');
      expect(resources.tr.translation.common.welcome).toBe('Hoş Geldiniz');
    });

    it('should have correct English common translations', () => {
      expect(resources.en.translation.common.loading).toBe('Loading...');
      expect(resources.en.translation.common.save).toBe('Save');
      expect(resources.en.translation.common.cancel).toBe('Cancel');
      expect(resources.en.translation.common.welcome).toBe('Welcome');
    });

    it('should have correct auth translations', () => {
      expect(resources.tr.translation.auth.login).toBe('Giriş Yap');
      expect(resources.en.translation.auth.login).toBe('Login');
      expect(resources.tr.translation.auth.register).toBe('Kayıt Ol');
      expect(resources.en.translation.auth.register).toBe('Register');
    });

    it('should have correct error translations', () => {
      expect(resources.tr.translation.errors.unauthorized).toBe('Yetkilendirme gerekli');
      expect(resources.en.translation.errors.unauthorized).toBe('Authentication required');
    });
  });

  describe('isSupportedLanguage', () => {
    it('should return true for Turkish', () => {
      expect(isSupportedLanguage('tr')).toBe(true);
    });

    it('should return true for English', () => {
      expect(isSupportedLanguage('en')).toBe(true);
    });

    it('should return false for unsupported language', () => {
      expect(isSupportedLanguage('fr')).toBe(false);
      expect(isSupportedLanguage('de')).toBe(false);
      expect(isSupportedLanguage('es')).toBe(false);
    });

    it('should return false for empty string', () => {
      expect(isSupportedLanguage('')).toBe(false);
    });

    it('should return false for invalid input', () => {
      expect(isSupportedLanguage('invalid')).toBe(false);
      expect(isSupportedLanguage('TR')).toBe(false); // Case sensitive
    });
  });

  describe('getCurrentLanguage', () => {
    it('should return a supported locale', () => {
      const result = getCurrentLanguage();
      expect(SUPPORTED_LOCALES).toContain(result);
    });

    it('should return either tr or en', () => {
      const result = getCurrentLanguage();
      expect(['tr', 'en']).toContain(result);
    });
  });

  describe('translation content validation', () => {
    it('should have all required common keys', () => {
      const trCommon = resources.tr.translation.common as Record<string, string>;
      const enCommon = resources.en.translation.common as Record<string, string>;
      const requiredKeys = [
        'loading',
        'error',
        'retry',
        'cancel',
        'save',
        'delete',
        'edit',
        'close',
        'back',
        'next',
        'done',
        'search',
        'noResults',
        'welcome',
        'getStarted',
      ];

      requiredKeys.forEach((key) => {
        expect(trCommon[key]).toBeDefined();
        expect(enCommon[key]).toBeDefined();
      });
    });

    it('should have all required auth keys', () => {
      const trAuth = resources.tr.translation.auth as Record<string, string>;
      const enAuth = resources.en.translation.auth as Record<string, string>;
      const requiredKeys = [
        'login',
        'logout',
        'register',
        'email',
        'password',
        'forgotPassword',
        'createAccount',
      ];

      requiredKeys.forEach((key) => {
        expect(trAuth[key]).toBeDefined();
        expect(enAuth[key]).toBeDefined();
      });
    });

    it('should have all required error keys', () => {
      const trErrors = resources.tr.translation.errors as Record<string, string>;
      const enErrors = resources.en.translation.errors as Record<string, string>;
      const requiredKeys = ['unauthorized', 'forbidden', 'notFound', 'serverError', 'networkError'];

      requiredKeys.forEach((key) => {
        expect(trErrors[key]).toBeDefined();
        expect(enErrors[key]).toBeDefined();
      });
    });
  });

  describe('constants', () => {
    it('should have Turkish as default locale', () => {
      expect(DEFAULT_LOCALE).toBe('tr');
    });

    it('should have both tr and en in supported locales', () => {
      expect(SUPPORTED_LOCALES).toContain('tr');
      expect(SUPPORTED_LOCALES).toContain('en');
    });

    it('should have at least 2 supported locales', () => {
      expect(SUPPORTED_LOCALES.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('translation structure', () => {
    it('should have language namespace for language-related strings', () => {
      expect(resources.tr.translation.language).toBeDefined();
      expect(resources.en.translation.language).toBeDefined();
    });

    it('should have language.current key', () => {
      expect(resources.tr.translation.language.current).toBe('Türkçe');
      expect(resources.en.translation.language.current).toBe('English');
    });

    it('should have language.switchTo key', () => {
      expect(resources.tr.translation.language.switchTo).toBeDefined();
      expect(resources.en.translation.language.switchTo).toBeDefined();
    });

    it('should have home namespace with subtitle', () => {
      expect(resources.tr.translation.home).toBeDefined();
      expect(resources.en.translation.home).toBeDefined();
      expect(resources.tr.translation.home.subtitle).toBeDefined();
      expect(resources.en.translation.home.subtitle).toBeDefined();
    });
  });

  describe('type definitions', () => {
    it('resources should be typed correctly', () => {
      // Type checks - these would fail compilation if types were wrong
      const trTranslation: typeof resources.tr.translation = resources.tr.translation;
      const enTranslation: typeof resources.en.translation = resources.en.translation;

      expect(trTranslation).toBeDefined();
      expect(enTranslation).toBeDefined();
    });

    it('should have same structure for both locales', () => {
      const trNamespaces = Object.keys(resources.tr.translation);
      const enNamespaces = Object.keys(resources.en.translation);

      expect(trNamespaces.sort()).toEqual(enNamespaces.sort());
    });
  });
});
