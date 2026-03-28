'use client';

import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  const { t } = useTranslation('errors');

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-red-500">{t('somethingWrong')}</h1>
        <p className="mt-4 text-lg text-gray-600 dark:text-gray-300">
          {error.message || t('somethingWrong')}
        </p>
        <button
          onClick={reset}
          className="bg-primary-500 hover:bg-primary-600 mt-6 inline-block rounded-md px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm"
        >
          {t('tryAgain')}
        </button>
      </div>
    </main>
  );
}
