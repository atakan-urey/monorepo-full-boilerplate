/**
 * Locale Decorators
 *
 * Parameter decorators for extracting locale and translation function
 * from the request object (set by I18nInterceptor).
 *
 * @example
 * ```typescript
 * import { Locale, Translation } from '@boilerplate/shared-backend/nestjs';
 * import type { SupportedLocale } from '@boilerplate/types';
 *
 * @Controller('products')
 * export class ProductsController {
 *   @Get()
 *   findAll(
 *     @Locale() locale: SupportedLocale,
 *     @Translation() t: (key: string) => string,
 *   ) {
 *     return { message: t('products.listTitle'), locale };
 *   }
 * }
 * ```
 */

import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

export const Locale = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest<Record<string, unknown>>();
  return request['locale'];
});

export const Translation = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest<Record<string, unknown>>();
  return request['t'];
});
