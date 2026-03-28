import { Logger } from '../logger';

// ============ Types ============

export interface TelegramConfig {
  botToken: string;
  chatId: string;
  criticalChatId?: string | undefined; // Optional separate chat for critical alerts
  parseMode?: 'Markdown' | 'MarkdownV2' | 'HTML';
  disableNotification?: boolean;
  disableWebPagePreview?: boolean;
}

export interface AlertmanagerWebhookPayload {
  version: string;
  groupKey: string;
  truncatedAlerts: number;
  status: 'firing' | 'resolved';
  receiver: string;
  groupLabels: Record<string, string>;
  commonLabels: Record<string, string>;
  commonAnnotations: Record<string, string>;
  externalURL: string;
  alerts: AlertmanagerAlert[];
}

export interface AlertmanagerAlert {
  status: 'firing' | 'resolved';
  labels: Record<string, string>;
  annotations: Record<string, string>;
  startsAt: string;
  endsAt: string;
  generatorURL: string;
  fingerprint: string;
}

// ============ Telegram Service ============

/**
 * Telegram Alert Service
 * Sends alerts from Alertmanager to Telegram
 */
export class TelegramAlertService {
  private botToken: string;
  private chatId: string;
  private criticalChatId: string;
  private parseMode: string;
  private disableNotification: boolean;
  private disableWebPagePreview: boolean;
  private logger: Logger | undefined;

  constructor(config: TelegramConfig, logger?: Logger) {
    this.botToken = config.botToken;
    this.chatId = config.chatId;
    this.criticalChatId = config.criticalChatId || config.chatId;
    this.parseMode = config.parseMode || 'Markdown';
    this.disableNotification = config.disableNotification ?? false;
    this.disableWebPagePreview = config.disableWebPagePreview ?? true;
    this.logger = logger;
  }

  /**
   * Send a message to Telegram
   */
  async sendMessage(text: string, isCritical: boolean = false): Promise<boolean> {
    const chatId = isCritical ? this.criticalChatId : this.chatId;
    const url = `https://api.telegram.org/bot${this.botToken}/sendMessage`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: this.parseMode,
          disable_notification: this.disableNotification,
          disable_web_page_preview: this.disableWebPagePreview,
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        this.logger?.error('Telegram API error', {
          statusCode: response.status,
          errorMessage: errorData,
        });
        return false;
      }

      return true;
    } catch (error) {
      this.logger?.error('Failed to send Telegram message', error as Error);
      return false;
    }
  }

  /**
   * Format and send Alertmanager webhook payload
   */
  async processAlertmanagerWebhook(payload: AlertmanagerWebhookPayload): Promise<boolean> {
    const messages = payload.alerts.map((alert) => this.formatAlert(alert, payload.status));

    const results = await Promise.all(
      messages.map((msg) => {
        const isCritical = payload.commonLabels['severity'] === 'critical';
        return this.sendMessage(msg, isCritical);
      }),
    );

    return results.every((r) => r);
  }

  /**
   * Format a single alert for Telegram
   */
  private formatAlert(alert: AlertmanagerAlert, _groupStatus: string): string {
    const status = alert.status;
    const severity = alert.labels['severity'] || 'unknown';
    const alertname = alert.labels['alertname'] || 'Unknown Alert';
    const service = alert.labels['job'] || alert.labels['service'] || 'unknown';

    // Status emoji
    const statusEmoji = this.getStatusEmoji(status, severity);

    // Format annotations
    const summary = alert.annotations['summary'] || '';
    const description = alert.annotations['description'] || '';
    const runbook = alert.annotations['runbook'] || '';

    // Format time
    const startsAt = new Date(alert.startsAt).toLocaleString('tr-TR', {
      timeZone: 'Europe/Istanbul',
    });

    let message = `${statusEmoji} *${alertname}*\n\n`;
    message += `*Status:* ${status.toUpperCase()}\n`;
    message += `*Severity:* ${severity}\n`;
    message += `*Service:* ${service}\n`;
    message += `*Started:* ${startsAt}\n`;

    if (summary) {
      message += `\n*Summary:*\n${this.escapeMarkdown(summary)}\n`;
    }

    if (description) {
      message += `\n*Description:*\n${this.escapeMarkdown(description)}\n`;
    }

    if (runbook && status === 'firing') {
      message += `\n*Runbook:*\n\`\`\`\n${runbook}\n\`\`\``;
    }

    if (status === 'resolved') {
      const endsAt = new Date(alert.endsAt).toLocaleString('tr-TR', {
        timeZone: 'Europe/Istanbul',
      });
      message += `\n*Resolved at:* ${endsAt}`;
    }

    return message;
  }

  /**
   * Get emoji based on status and severity
   */
  private getStatusEmoji(status: string, severity: string): string {
    if (status === 'resolved') {
      return '\u2705'; // Green checkmark
    }

    switch (severity) {
      case 'critical':
        return '\uD83D\uDD25'; // Fire
      case 'warning':
        return '\u26A0\uFE0F'; // Warning
      case 'info':
        return '\u2139\uFE0F'; // Info
      default:
        return '\uD83D\uDEA8'; // Siren
    }
  }

  /**
   * Escape special Markdown characters
   */
  private escapeMarkdown(text: string): string {
    if (this.parseMode === 'MarkdownV2') {
      // MarkdownV2 requires escaping many special characters
      return text.replace(/([_*[\]()~`>#+\-=|{}.!])/g, '\\$1');
    }
    // Basic Markdown - only escape a few characters (underscore, asterisk, backtick, bracket)
    return text.replace(/([_*`[\]])/g, '\\$1');
  }

  /**
   * Send a test message to verify configuration
   */
  async sendTestMessage(): Promise<boolean> {
    const message = `\u2705 *Telegram Alert Test*\n\nThis is a test message from Alertmanager webhook.\nTimestamp: ${new Date().toISOString()}`;
    return this.sendMessage(message, false);
  }
}

// ============ Singleton Instance ============

let defaultTelegramService: TelegramAlertService | null = null;

/**
 * Initialize Telegram alert service
 */
export const initializeTelegramAlerts = (
  config: TelegramConfig,
  logger?: Logger,
): TelegramAlertService => {
  defaultTelegramService = new TelegramAlertService(config, logger);
  return defaultTelegramService;
};

/**
 * Get Telegram alert service instance
 */
export const getTelegramAlertService = (): TelegramAlertService => {
  if (!defaultTelegramService) {
    throw new Error('TelegramAlertService not initialized. Call initializeTelegramAlerts() first.');
  }
  return defaultTelegramService;
};

// ============ Direct Alert Functions ============

/**
 * Send a direct alert to Telegram (bypassing Alertmanager)
 * Useful for application-level alerts
 */
export const sendTelegramAlert = async (
  message: string,
  severity: 'critical' | 'warning' | 'info' = 'warning',
): Promise<boolean> => {
  const service = getTelegramAlertService();
  const emoji =
    severity === 'critical'
      ? '\uD83D\uDD25'
      : severity === 'warning'
        ? '\u26A0\uFE0F'
        : '\u2139\uFE0F';
  const formattedMessage = `${emoji} *Alert*\n\n${message}`;
  return service.sendMessage(formattedMessage, severity === 'critical');
};
