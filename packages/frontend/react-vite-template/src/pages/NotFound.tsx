import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui';

export function NotFoundPage() {
  const { t } = useTranslation('errors');

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-gray-300 dark:text-gray-700">404</h1>
        <h2 className="mt-4 text-2xl font-semibold">{t('pageNotFound')}</h2>
        <p className="mt-2 text-gray-500 dark:text-gray-400">{t('pageNotFoundDescription')}</p>
        <div className="mt-8">
          <Link to="/">
            <Button variant="primary">{t('goHome')}</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
