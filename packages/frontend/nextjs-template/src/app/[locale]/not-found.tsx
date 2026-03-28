'use client';

import { useTranslation } from 'react-i18next';
import Link from 'next/link';
import { useParams } from 'next/navigation';

export default function NotFound() {
  const { t } = useTranslation('errors');
  const params = useParams();
  const locale = params.locale as string;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-gray-900 dark:text-white">404</h1>
        <p className="mt-4 text-lg text-gray-600 dark:text-gray-300">{t('pageNotFound')}</p>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          {t('pageNotFoundDescription')}
        </p>
        <Link
          href={`/${locale}`}
          className="bg-primary-500 hover:bg-primary-600 mt-6 inline-block rounded-md px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm"
        >
          {t('goHome')}
        </Link>
      </div>
    </main>
  );
}
