import { notFound } from 'next/navigation';

import { SUPPORTED_LOCALES } from '@boilerplate/types';
import type { SupportedLocale } from '@boilerplate/types';

import { Providers } from '@/components/providers';
import { SetLocale } from '@/components/set-locale';

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;

  // Validate locale
  if (!SUPPORTED_LOCALES.includes(locale as SupportedLocale)) {
    notFound();
  }

  return (
    <Providers>
      <SetLocale locale={locale} />
      {children}
    </Providers>
  );
}
