import { View, Text, Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { changeLanguage, getCurrentLanguage } from '@boilerplate/shared-mobile';
import { LOCALE_NATIVE_NAMES, SUPPORTED_LOCALES, type SupportedLocale } from '@boilerplate/types';
import { useState, useCallback } from 'react';

/**
 * Language Switcher Component for Mobile
 *
 * Displays buttons to switch between available locales.
 * Persists selection to AsyncStorage.
 *
 * @example
 * ```tsx
 * <LanguageSwitcher />
 * ```
 */
export function LanguageSwitcher() {
  // Hook triggers re-render on language change
  useTranslation();
  const [currentLang, setCurrentLang] = useState<SupportedLocale>(getCurrentLanguage());

  const handleChange = useCallback(async (lang: SupportedLocale) => {
    await changeLanguage(lang);
    setCurrentLang(lang);
  }, []);

  return (
    <View className="flex-row items-center gap-1">
      {SUPPORTED_LOCALES.map((loc) => (
        <Pressable
          key={loc}
          onPress={() => handleChange(loc)}
          className={`rounded px-3 py-1.5 ${
            currentLang === loc ? 'bg-primary-500' : 'bg-gray-100 dark:bg-gray-800'
          }`}
        >
          <Text
            className={`text-sm font-medium ${
              currentLang === loc ? 'text-white' : 'text-gray-700 dark:text-gray-300'
            }`}
          >
            {loc.toUpperCase()}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

/**
 * Dropdown-style Language Switcher
 *
 * Shows current language with full name.
 * Useful for settings screens.
 */
export function LanguageSwitcherDropdown() {
  // Hook triggers re-render on language change
  useTranslation();
  const [currentLang, setCurrentLang] = useState<SupportedLocale>(getCurrentLanguage());
  const [isOpen, setIsOpen] = useState(false);

  const handleChange = useCallback(async (lang: SupportedLocale) => {
    await changeLanguage(lang);
    setCurrentLang(lang);
    setIsOpen(false);
  }, []);

  return (
    <View className="relative">
      <Pressable
        onPress={() => setIsOpen(!isOpen)}
        className="flex-row items-center justify-between rounded-lg border border-gray-300 bg-white px-4 py-3 dark:border-gray-600 dark:bg-gray-800"
      >
        <Text className="text-base text-gray-900 dark:text-white">
          {LOCALE_NATIVE_NAMES[currentLang]}
        </Text>
        <Text className="text-gray-500">▼</Text>
      </Pressable>

      {isOpen && (
        <View className="absolute left-0 right-0 top-14 z-50 rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-600 dark:bg-gray-800">
          {SUPPORTED_LOCALES.map((loc) => (
            <Pressable
              key={loc}
              onPress={() => handleChange(loc)}
              className={`px-4 py-3 ${
                currentLang === loc ? 'bg-primary-50 dark:bg-primary-900/20' : ''
              }`}
            >
              <Text
                className={`text-base ${
                  currentLang === loc
                    ? 'font-semibold text-primary-600 dark:text-primary-400'
                    : 'text-gray-900 dark:text-white'
                }`}
              >
                {LOCALE_NATIVE_NAMES[loc]}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
