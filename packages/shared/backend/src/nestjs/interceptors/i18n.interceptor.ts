/**
 * i18n Interceptor (NestJS)
 *
 * NestJS port of the Express i18n middleware. Detects the user's preferred
 * locale from multiple sources and attaches locale and translation function
 * to the request object.
 *
 * Locale detection order (first match wins):
 *   1. Query parameter (?lang=tr)
 *   2. Cookie
 *   3. Custom header
 *   4. Accept-Language header
 *   5. Default locale
 *
 * @example
 * ```typescript
 * import { I18nInterceptor, Locale, Translation } from '@boilerplate/shared-backend/nestjs';
 *
 * // Register globally
 * app.useGlobalInterceptors(new I18nInterceptor());
 *
 * // Use in controller
 * @Controller('products')
 * export class ProductsController {
 *   @Get()
 *   findAll(
 *     @Locale() locale: SupportedLocale,
 *     @Translation() t: (key: string) => string,
 *   ) {
 *     return { message: t('products.title'), locale };
 *   }
 * }
 * ```
 */

import {
  Injectable,
  type NestInterceptor,
  type ExecutionContext,
  type CallHandler,
  Inject,
  Optional,
} from '@nestjs/common';
import { type Observable } from 'rxjs';
import {
  type SupportedLocale,
  type LocaleDetectionSource,
  DEFAULT_LOCALE,
  isLocaleSupported,
} from '@boilerplate/types';
import { i18nService } from '../../i18n/i18n.service';

// ============================================
// Types
// ============================================

/**
 * i18n Interceptor configuration options
 */
export interface I18nInterceptorOptions {
  /** Query parameter name for locale detection (default: 'lang') */
  queryParam?: string;
  /** Cookie name for locale detection (default: 'locale') */
  cookieName?: string;
  /** Custom header name for locale detection */
  headerName?: string;
  /** Default locale if none detected */
  defaultLocale?: SupportedLocale;
}

/**
 * Injection token for i18n interceptor options
 */
export const I18N_INTERCEPTOR_OPTIONS_TOKEN = 'I18N_INTERCEPTOR_OPTIONS';

// ============================================
// Default options
// ============================================

interface I18nResolvedOptions {
  queryParam: string;
  cookieName: string;
  headerName?: string;
  defaultLocale: SupportedLocale;
}

const DEFAULT_OPTIONS: I18nResolvedOptions = {
  queryParam: 'lang',
  cookieName: 'locale',
  defaultLocale: DEFAULT_LOCALE,
};

// ============================================
// Locale detection (framework-agnostic logic)
// ============================================

/**
 * Detect locale from request (same logic as Express middleware)
 */
function detectLocale(
  request: Record<string, unknown>,
  options: I18nResolvedOptions,
): { locale: SupportedLocale; source: LocaleDetectionSource } {
  // 1. Query parameter (?lang=tr)
  if (options.queryParam) {
    const query = request['query'] as Record<string, string | undefined> | undefined;
    const queryLocale = query?.[options.queryParam];
    if (queryLocale && isLocaleSupported(queryLocale)) {
      return { locale: queryLocale, source: 'query' };
    }
  }

  // 2. Cookie
  if (options.cookieName) {
    const cookies = request['cookies'] as Record<string, string | undefined> | undefined;
    const cookieLocale = cookies?.[options.cookieName];
    if (cookieLocale && isLocaleSupported(cookieLocale)) {
      return { locale: cookieLocale, source: 'cookie' };
    }
  }

  // 3. Custom header
  const headers = request['headers'] as Record<string, string | string[] | undefined> | undefined;

  if (options.headerName && headers) {
    const headerLocale = headers[options.headerName];
    if (typeof headerLocale === 'string' && isLocaleSupported(headerLocale)) {
      return { locale: headerLocale, source: 'header' };
    }
  }

  // 4. Accept-Language header
  if (headers) {
    const acceptLanguage = headers['accept-language'];
    if (typeof acceptLanguage === 'string') {
      const parsed = parseAcceptLanguage(acceptLanguage);
      for (const { code } of parsed) {
        if (isLocaleSupported(code)) {
          return { locale: code, source: 'header' };
        }
      }
    }
  }

  // 5. Default
  return {
    locale: options.defaultLocale || DEFAULT_LOCALE,
    source: 'default',
  };
}

/**
 * Parse Accept-Language header into sorted language codes
 */
function parseAcceptLanguage(header: string): Array<{ code: string; q: number }> {
  return header
    .split(',')
    .map((lang) => {
      const parts = lang.trim().split(';q=');
      const langCode = parts[0];
      const qValue = parts[1];
      const code = langCode?.split('-')[0]?.toLowerCase() || '';
      return {
        code,
        q: qValue ? parseFloat(qValue) : 1,
      };
    })
    .filter((item) => item.code.length > 0)
    .sort((a, b) => b.q - a.q);
}

// ============================================
// Interceptor
// ============================================

@Injectable()
export class I18nInterceptor implements NestInterceptor {
  private readonly options: I18nResolvedOptions;

  constructor(
    @Optional()
    @Inject(I18N_INTERCEPTOR_OPTIONS_TOKEN)
    options?: I18nInterceptorOptions,
  ) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Record<string, unknown>>();

    // Detect locale from request
    const { locale, source } = detectLocale(request, this.options);

    // Attach locale and source to request
    request['locale'] = locale;
    request['localeSource'] = source;

    // Attach translation function scoped to detected locale
    request['t'] = (key: string, interpolation?: Record<string, unknown>) => {
      return i18nService.t(key, locale, interpolation);
    };

    return next.handle();
  }
}
