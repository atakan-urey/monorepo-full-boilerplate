/**
 * Email Service
 *
 * Resend-based email service with React Email template support
 */

import { Resend } from 'resend';
import { render } from '@react-email/render';
import type { ComponentType, ReactElement } from 'react';
import { createElement } from 'react';

/**
 * Email service configuration
 */
export interface EmailConfig {
  apiKey: string;
  from: string;
  replyTo?: string;
  logger?: { error: (msg: string, ...args: unknown[]) => void };
}

/**
 * Email attachment
 */
export interface EmailAttachment {
  filename: string;
  content: Buffer | string;
  contentType?: string;
}

/**
 * Options for sending a templated email
 */
export interface SendEmailOptions<T extends Record<string, unknown>> {
  to: string | string[];
  subject: string;
  template: ComponentType<T>;
  props: T;
  cc?: string | string[];
  bcc?: string | string[];
  attachments?: EmailAttachment[];
  replyTo?: string;
}

/**
 * Options for sending raw HTML email
 */
export interface SendRawEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  cc?: string | string[];
  bcc?: string | string[];
  attachments?: EmailAttachment[];
  replyTo?: string;
}

/**
 * Result of sending an email
 */
export interface EmailResult {
  id: string;
  success: boolean;
}

/**
 * Email Service class for sending emails with Resend
 *
 * @example
 * const emailService = new EmailService({
 *   apiKey: process.env.RESEND_API_KEY!,
 *   from: 'noreply@example.com',
 * });
 *
 * await emailService.send({
 *   to: 'user@example.com',
 *   subject: 'Welcome!',
 *   template: WelcomeEmail,
 *   props: { username: 'John' },
 * });
 */
export class EmailService {
  private resend: Resend;
  private from: string;
  private defaultReplyTo: string | undefined;
  private logger: { error: (msg: string, ...args: unknown[]) => void };

  constructor(config: EmailConfig) {
    this.resend = new Resend(config.apiKey);
    this.from = config.from;
    this.defaultReplyTo = config.replyTo;
    this.logger = config.logger ?? console;
  }

  /**
   * Send an email using a React Email template
   *
   * @param options - Email options with template
   * @returns Email result with ID
   */
  async send<T extends Record<string, unknown>>(
    options: SendEmailOptions<T>,
  ): Promise<EmailResult> {
    const { template, props, to, subject, cc, bcc, attachments, replyTo } = options;

    // Create React element from template
    const element = createElement(template, props) as ReactElement;

    // Render to HTML
    const html = await render(element);

    // Build email options
    const emailOptions: Parameters<typeof this.resend.emails.send>[0] = {
      from: this.from,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
    };

    if (cc) {
      emailOptions.cc = Array.isArray(cc) ? cc : [cc];
    }
    if (bcc) {
      emailOptions.bcc = Array.isArray(bcc) ? bcc : [bcc];
    }

    const replyToValue = replyTo ?? this.defaultReplyTo;
    if (replyToValue !== undefined) {
      emailOptions.replyTo = replyToValue;
    }

    if (attachments) {
      emailOptions.attachments = attachments.map((att) => ({
        filename: att.filename,
        content: att.content,
      }));
    }

    // Send via Resend
    const { data, error } = await this.resend.emails.send(emailOptions);

    if (error) {
      throw new Error(`Failed to send email: ${error.message}`);
    }

    return {
      id: data?.id ?? '',
      success: true,
    };
  }

  /**
   * Send a raw HTML email
   *
   * @param options - Email options with HTML content
   * @returns Email result with ID
   */
  async sendRaw(options: SendRawEmailOptions): Promise<EmailResult> {
    const { to, subject, html, text, cc, bcc, attachments, replyTo } = options;

    // Build email options
    const emailOptions: Parameters<typeof this.resend.emails.send>[0] = {
      from: this.from,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
    };

    if (text) {
      emailOptions.text = text;
    }
    if (cc) {
      emailOptions.cc = Array.isArray(cc) ? cc : [cc];
    }
    if (bcc) {
      emailOptions.bcc = Array.isArray(bcc) ? bcc : [bcc];
    }

    const replyToValue = replyTo ?? this.defaultReplyTo;
    if (replyToValue !== undefined) {
      emailOptions.replyTo = replyToValue;
    }

    if (attachments) {
      emailOptions.attachments = attachments.map((att) => ({
        filename: att.filename,
        content: att.content,
      }));
    }

    const { data, error } = await this.resend.emails.send(emailOptions);

    if (error) {
      throw new Error(`Failed to send email: ${error.message}`);
    }

    return {
      id: data?.id ?? '',
      success: true,
    };
  }

  /**
   * Send a batch of emails
   *
   * @param emails - Array of email options
   * @returns Array of email results
   */
  async sendBatch<T extends Record<string, unknown>>(
    emails: SendEmailOptions<T>[],
  ): Promise<EmailResult[]> {
    const results = await Promise.allSettled(emails.map((email) => this.send(email)));

    return results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return result.value;
      }

      this.logger.error(`Failed to send email ${index}:`, result.reason);
      return {
        id: '',
        success: false,
      };
    });
  }
}
