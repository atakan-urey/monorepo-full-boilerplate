'use client';

import { useTranslation } from 'react-i18next';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { LOCALE_NATIVE_NAMES, SUPPORTED_LOCALES, type SupportedLocale } from '@boilerplate/types';

export function LocaleSwitcher() {
  const { i18n, t } = useTranslation('language');
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const currentLocale = (params.locale as string) || i18n.language;

  const handleChange = (newLocale: SupportedLocale) => {
    // Replace current locale segment in URL
    const segments = pathname.split('/');

    if (segments[1] && SUPPORTED_LOCALES.includes(segments[1] as SupportedLocale)) {
      segments[1] = newLocale;
    }

    i18n.changeLanguage(newLocale);
    router.push(segments.join('/'));
  };

  return (
    <div className="relative inline-block">
      <label htmlFor="locale-select" className="sr-only">
        {t('switchTo')}
      </label>
      <select
        id="locale-select"
        value={currentLocale}
        onChange={(e) => handleChange(e.target.value as SupportedLocale)}
        className="focus:border-primary-500 focus:ring-primary-500 appearance-none rounded-md border border-gray-300 bg-white px-3 py-2 pr-8 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:ring-1 focus:outline-none dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
      >
        {SUPPORTED_LOCALES.map((loc) => (
          <option key={loc} value={loc}>
            {LOCALE_NATIVE_NAMES[loc]}
          </option>
        ))}
      </select>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
        <svg className="h-4 w-4 fill-current" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
      </div>
    </div>
  );
}

export function LocaleSwitcherMinimal() {
  const { i18n } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const currentLocale = (params.locale as string) || i18n.language;

  const handleSwitch = (newLocale: SupportedLocale) => {
    const segments = pathname.split('/');

    if (segments[1] && SUPPORTED_LOCALES.includes(segments[1] as SupportedLocale)) {
      segments[1] = newLocale;
    }

    i18n.changeLanguage(newLocale);
    router.push(segments.join('/'));
  };

  return (
    <div className="flex items-center gap-1">
      {SUPPORTED_LOCALES.map((loc) => (
        <button
          key={loc}
          onClick={() => handleSwitch(loc)}
          className={`rounded px-2 py-1 text-sm font-medium transition-colors ${
            currentLocale === loc
              ? 'bg-primary-500 text-white'
              : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
          }`}
          aria-current={currentLocale === loc ? 'true' : undefined}
        >
          {loc.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
