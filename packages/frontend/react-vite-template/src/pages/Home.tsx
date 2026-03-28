import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui';

export function HomePage() {
  const { t, i18n } = useTranslation('home');

  const toggleLanguage = () => {
    const nextLang = i18n.language === 'tr' ? 'en' : 'tr';
    i18n.changeLanguage(nextLang);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="text-center">
        <p className="text-lg text-gray-600 dark:text-gray-400">{t('welcome')}</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">{t('title')}</h1>
        <p className="mt-4 max-w-xl text-gray-500 dark:text-gray-400">{t('subtitle')}</p>

        <div className="mt-8 flex items-center justify-center gap-4">
          <Link to="/dashboard">
            <Button variant="primary" size="lg">
              {t('getStarted', { ns: 'common' })}
            </Button>
          </Link>
          <Button variant="outline" size="lg" onClick={toggleLanguage}>
            {t('switchTo', { ns: 'language' })} ({t('current', { ns: 'language' })})
          </Button>
        </div>
      </div>
    </div>
  );
}
