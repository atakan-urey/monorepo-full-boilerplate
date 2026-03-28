/**
 * Alert Integration Module
 *
 * Provides direct alert functions for various notification channels.
 *
 * @module @boilerplate/shared-backend/observability/alerts
 *
 * @example
 * ```typescript
 * import {
 *   initializeTelegramAlerts,
 *   sendTelegramAlert,
 * } from '@boilerplate/shared-backend/observability/alerts';
 *
 * // Initialize
 * initializeTelegramAlerts({
 *   botToken: process.env.TELEGRAM_BOT_TOKEN!,
 *   chatId: process.env.TELEGRAM_CHAT_ID!,
 * });
 *
 * // Send alert
 * await sendTelegramAlert('Database connection lost!', 'critical');
 * ```
 */

// Telegram
export {
  TelegramAlertService,
  initializeTelegramAlerts,
  getTelegramAlertService,
  sendTelegramAlert,
} from './telegram-webhook';
export type {
  TelegramConfig,
  AlertmanagerWebhookPayload,
  AlertmanagerAlert,
} from './telegram-webhook';
