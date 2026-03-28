'use client';

import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

export function SetLocale({ locale }: { locale: string }) {
  const { i18n } = useTranslation();

  useEffect(() => {
    document.documentElement.lang = locale;

    if (i18n.language !== locale) {
      i18n.changeLanguage(locale);
    }
  }, [locale, i18n]);

  return null;
}
