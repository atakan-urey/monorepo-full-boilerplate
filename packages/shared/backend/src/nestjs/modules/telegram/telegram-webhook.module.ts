/**
 * Telegram Webhook Module (NestJS)
 *
 * Provides Alertmanager -> Telegram webhook integration as a NestJS module.
 *
 * @example
 * ```typescript
 * import { TelegramWebhookModule } from '@boilerplate/shared-backend/nestjs';
 *
 * // Static registration
 * @Module({
 *   imports: [
 *     TelegramWebhookModule.register({
 *       botToken: process.env.TELEGRAM_BOT_TOKEN!,
 *       chatId: process.env.TELEGRAM_CHAT_ID!,
 *     }),
 *   ],
 * })
 * export class AppModule {}
 *
 * // Dynamic registration with async config
 * @Module({
 *   imports: [
 *     TelegramWebhookModule.registerAsync({
 *       useFactory: (configService: ConfigService) => ({
 *         botToken: configService.get('TELEGRAM_BOT_TOKEN')!,
 *         chatId: configService.get('TELEGRAM_CHAT_ID')!,
 *       }),
 *       inject: [ConfigService],
 *     }),
 *   ],
 * })
 * export class AppModule {}
 * ```
 */

import { Module, DynamicModule } from '@nestjs/common';
import type { Provider, Type, FactoryProvider } from '@nestjs/common';
import type { TelegramConfig } from '../../../observability/alerts/telegram-webhook';
import { TelegramWebhookController, TELEGRAM_CONFIG } from './telegram-webhook.controller';

export interface TelegramModuleAsyncOptions {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  useFactory: (...args: any[]) => TelegramConfig | Promise<TelegramConfig>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  inject?: Array<Type<any> | string | symbol>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  imports?: Array<Type<any> | DynamicModule>;
}

@Module({})
export class TelegramWebhookModule {
  /**
   * Register the module with static configuration
   */
  static register(config: TelegramConfig): DynamicModule {
    const configProvider: Provider = {
      provide: TELEGRAM_CONFIG,
      useValue: config,
    };

    return {
      module: TelegramWebhookModule,
      controllers: [TelegramWebhookController],
      providers: [configProvider],
      exports: [configProvider],
    };
  }

  /**
   * Register the module with async configuration (e.g., from ConfigService)
   */
  static registerAsync(options: TelegramModuleAsyncOptions): DynamicModule {
    const asyncProvider: FactoryProvider = {
      provide: TELEGRAM_CONFIG,
      useFactory: options.useFactory,
      inject: options.inject || [],
    };

    return {
      module: TelegramWebhookModule,
      imports: options.imports || [],
      controllers: [TelegramWebhookController],
      providers: [asyncProvider],
      exports: [asyncProvider],
    };
  }
}
