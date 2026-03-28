/**
 * i18n Service Tests
 *
 * Tests the I18nService class functionality.
 * Focuses on service behavior rather than i18next internals.
 */

import { I18nService } from '../i18n.service';
import { DEFAULT_LOCALE } from '@boilerplate/types';

describe('I18nService', () => {
  describe('uninitialized state', () => {
    let service: I18nService;

    beforeEach(() => {
      service = new I18nService();
    });

    it('should not be initialized by default', () => {
      expect(service.isInitialized()).toBe(false);
    });

    it('should return default locale when not initialized', () => {
      expect(service.getCurrentLanguage()).toBe(DEFAULT_LOCALE);
    });

    it('should return key when translating without initialization', () => {
      const result = service.t('test.key');
      expect(result).toBe('test.key');
    });

    it('should return key with interpolation placeholder when not initialized', () => {
      const result = service.t('test.key', 'tr', { name: 'Test' });
      expect(result).toBe('test.key');
    });

    it('should return empty array for namespaces when not initialized', () => {
      expect(service.getLoadedNamespaces()).toEqual([]);
    });

    it('should return null for getInstance when not initialized', () => {
      expect(service.getInstance()).toBeNull();
    });

    it('should return false for exists when not initialized', () => {
      expect(service.exists('any.key')).toBe(false);
      expect(service.exists('common.loading')).toBe(false);
      expect(service.exists('common.loading', 'en')).toBe(false);
    });

    it('should throw error for getT when not initialized', () => {
      expect(() => service.getT()).toThrow('not initialized');
      expect(() => service.getT('tr')).toThrow('not initialized');
      expect(() => service.getT('en')).toThrow('not initialized');
    });

    it('should throw error for changeLanguage when not initialized', async () => {
      await expect(service.changeLanguage('en')).rejects.toThrow('not initialized');
      await expect(service.changeLanguage('tr')).rejects.toThrow('not initialized');
    });
  });

  describe('configuration', () => {
    let service: I18nService;

    beforeEach(() => {
      service = new I18nService();
    });

    it('should store config even before init', () => {
      // getConfig returns stored config before init is called
      expect(service.getConfig()).toEqual({});
    });

    it('should store config after init attempt', async () => {
      const config = {
        debug: true,
        defaultLocale: 'en' as const,
        localesPath: '/invalid/path',
      };

      try {
        await service.init(config);
      } catch {
        // May fail without actual locale files
      }

      expect(service.getConfig()).toEqual(config);
    });

    it('should not re-initialize if already initialized', async () => {
      // First init with config A
      const configA = { debug: false };
      try {
        await service.init(configA);
      } catch {
        // Mark as initialized manually for this test
        (service as unknown as { initialized: boolean }).initialized = true;
      }

      // Second init with config B should be ignored
      const configB = { debug: true };
      await service.init(configB);

      // Config should still be A (not B)
      expect(service.getConfig()).toEqual(configA);
    });
  });

  describe('error message helpers', () => {
    let service: I18nService;

    beforeEach(() => {
      service = new I18nService();
    });

    it('should format error message key correctly', () => {
      // When not initialized, returns the formatted key
      const result = service.getErrorMessage('UNAUTHORIZED', 'tr');
      expect(result).toBe('errors.UNAUTHORIZED');
    });

    it('should format validation message key correctly', () => {
      const result = service.getValidationMessage('required', 'tr');
      expect(result).toBe('validation.required');
    });

    it('should include namespace in error key', () => {
      const result = service.getErrorMessage('NOT_FOUND', 'en');
      expect(result).toBe('errors.NOT_FOUND');
    });

    it('should include namespace in validation key', () => {
      const result = service.getValidationMessage('minLength', 'en');
      expect(result).toBe('validation.minLength');
    });
  });

  describe('type safety', () => {
    it('should accept valid locales', () => {
      const service = new I18nService();

      // These should not throw type errors
      service.t('key', 'tr');
      service.t('key', 'en');
      service.getErrorMessage('UNAUTHORIZED', 'tr');
      service.getErrorMessage('FORBIDDEN', 'en');
    });

    it('should return DEFAULT_LOCALE constant correctly', () => {
      expect(DEFAULT_LOCALE).toBe('tr');
    });
  });
});
