/**
 * Telegram Webhook Controller (NestJS)
 *
 * Handles Alertmanager webhook payloads and forwards alerts to Telegram.
 * Framework-agnostic alert processing is delegated to TelegramAlertService.
 *
 * @example
 * ```typescript
 * import { TelegramWebhookModule } from '@boilerplate/shared-backend/nestjs';
 *
 * @Module({
 *   imports: [TelegramWebhookModule],
 * })
 * export class AppModule {}
 * ```
 */

import {
  Controller,
  Post,
  Get,
  Body,
  HttpCode,
  HttpStatus,
  Logger,
  Inject,
  Optional,
} from '@nestjs/common';

import { Public } from '../../decorators/public.decorator';
import {
  TelegramAlertService,
  type TelegramConfig,
  type AlertmanagerWebhookPayload,
} from '../../../observability/alerts/telegram-webhook';

// Injection token for TelegramConfig
export const TELEGRAM_CONFIG = 'TELEGRAM_CONFIG';

@Controller('webhooks/alertmanager')
export class TelegramWebhookController {
  private readonly logger = new Logger(TelegramWebhookController.name);
  private readonly telegramService: TelegramAlertService;

  constructor(
    @Inject(TELEGRAM_CONFIG)
    @Optional()
    config?: TelegramConfig,
  ) {
    if (!config) {
      this.logger.warn(
        'TelegramConfig not provided. Provide TELEGRAM_CONFIG via module providers.',
      );
      // Create a placeholder that will fail gracefully
      this.telegramService = new TelegramAlertService({
        botToken: '',
        chatId: '',
      });
    } else {
      this.telegramService = new TelegramAlertService(config);
    }
  }

  /**
   * Receive Alertmanager webhook and forward alerts to Telegram
   */
  @Public()
  @Post('telegram')
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Body() payload: AlertmanagerWebhookPayload,
  ): Promise<{ success: boolean; message?: string; error?: string }> {
    if (!payload || !payload.alerts) {
      this.logger.warn('Invalid Alertmanager webhook payload');
      return { success: false, error: 'Invalid payload' };
    }

    this.logger.log('Received Alertmanager webhook', {
      status: payload.status,
      alertCount: payload.alerts.length,
      receiver: payload.receiver,
    });

    try {
      const success = await this.telegramService.processAlertmanagerWebhook(payload);

      if (success) {
        return { success: true, message: 'Alerts sent to Telegram' };
      }

      return { success: false, error: 'Failed to send some alerts' };
    } catch (error) {
      this.logger.error('Error processing Alertmanager webhook', error);
      return { success: false, error: 'Internal server error' };
    }
  }

  /**
   * Send a test message to verify Telegram configuration
   */
  @Public()
  @Get('telegram/test')
  async testMessage(): Promise<{ success: boolean; message?: string; error?: string }> {
    try {
      const success = await this.telegramService.sendTestMessage();

      if (success) {
        return { success: true, message: 'Test message sent' };
      }

      return { success: false, error: 'Failed to send test message' };
    } catch (error) {
      this.logger.error('Error sending test message', error);
      return { success: false, error: 'Internal server error' };
    }
  }

  /**
   * Health check for Telegram webhook integration
   */
  @Public()
  @Get('telegram/health')
  healthCheck(): { success: boolean; configured: boolean } {
    // Check if the service has valid config by inspecting the injected config
    const isConfigured = Boolean(
      this.telegramService['botToken'] && this.telegramService['chatId'],
    );

    return {
      success: isConfigured,
      configured: isConfigured,
    };
  }
}
