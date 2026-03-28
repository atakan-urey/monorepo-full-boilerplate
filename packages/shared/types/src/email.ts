/**
 * Email Types
 *
 * Shared email-related types for Resend + React Email integration
 */

/**
 * Email service configuration
 */
export interface EmailConfig {
  apiKey: string;
  from: string;
  replyTo?: string;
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
 * Generic component type for email templates
 * This is a simplified version that works without React dependency
 */
export type EmailTemplateComponent<T = Record<string, unknown>> = (props: T) => unknown;

/**
 * Options for sending an email
 */
export interface SendEmailOptions<T = Record<string, unknown>> {
  to: string | string[];
  subject: string;
  template: EmailTemplateComponent<T>;
  props: T;
  cc?: string | string[];
  bcc?: string | string[];
  attachments?: EmailAttachment[];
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
}

/**
 * Result of sending an email
 */
export interface EmailResult {
  id: string;
  success: boolean;
}

/**
 * Welcome email template props
 */
export interface WelcomeEmailProps {
  username: string;
  loginUrl: string;
  logoUrl?: string;
}

/**
 * Email verification template props
 */
export interface VerifyEmailProps {
  username: string;
  verificationUrl: string;
  expiresIn: string;
}

/**
 * Password reset template props
 */
export interface ResetPasswordProps {
  username: string;
  resetUrl: string;
  expiresIn: string;
}

/**
 * Generic notification email template props
 */
export interface NotificationEmailProps {
  title: string;
  message: string;
  actionUrl?: string;
  actionLabel?: string;
}

/**
 * Base email layout props
 */
export interface EmailLayoutProps {
  children: unknown;
  previewText?: string;
  logoUrl?: string;
  footerText?: string;
}

/**
 * Email button component props
 */
export interface EmailButtonProps {
  href: string;
  children: unknown;
  variant?: 'primary' | 'secondary';
}

/**
 * Email header component props
 */
export interface EmailHeaderProps {
  logoUrl?: string;
  title?: string;
}

/**
 * Email footer component props
 */
export interface EmailFooterProps {
  companyName?: string;
  address?: string;
  unsubscribeUrl?: string;
}
