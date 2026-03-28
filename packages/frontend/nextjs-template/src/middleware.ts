import { NextResponse, type NextRequest } from 'next/server';

import { SUPPORTED_LOCALES, DEFAULT_LOCALE } from '@boilerplate/types';
import type { SupportedLocale } from '@boilerplate/types';

function getLocaleFromPath(pathname: string): SupportedLocale | null {
  const segments = pathname.split('/');
  const firstSegment = segments[1];

  if (firstSegment && SUPPORTED_LOCALES.includes(firstSegment as SupportedLocale)) {
    return firstSegment as SupportedLocale;
  }

  return null;
}

function getPreferredLocale(request: NextRequest): SupportedLocale {
  // 1. Check cookie
  const cookieLocale = request.cookies.get('NEXT_LOCALE')?.value;

  if (cookieLocale && SUPPORTED_LOCALES.includes(cookieLocale as SupportedLocale)) {
    return cookieLocale as SupportedLocale;
  }

  // 2. Check Accept-Language header
  const acceptLanguage = request.headers.get('accept-language');

  if (acceptLanguage) {
    for (const locale of SUPPORTED_LOCALES) {
      if (acceptLanguage.includes(locale)) {
        return locale;
      }
    }
  }

  // 3. Default
  return DEFAULT_LOCALE;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip static files and API routes
  if (pathname.startsWith('/_next') || pathname.startsWith('/api') || pathname.includes('.')) {
    return NextResponse.next();
  }

  const pathLocale = getLocaleFromPath(pathname);

  // If no locale in path, redirect to preferred locale
  if (!pathLocale) {
    const locale = getPreferredLocale(request);
    const url = request.nextUrl.clone();

    url.pathname = `/${locale}${pathname}`;

    const response = NextResponse.redirect(url);

    response.cookies.set('NEXT_LOCALE', locale, { path: '/' });

    return response;
  }

  // Set locale cookie for future requests
  const response = NextResponse.next();

  response.cookies.set('NEXT_LOCALE', pathLocale, { path: '/' });

  return response;
}

export const config = {
  matcher: ['/', '/(tr|en)/:path*', '/((?!api|_next|_vercel|.*\\..*).*)'],
};
