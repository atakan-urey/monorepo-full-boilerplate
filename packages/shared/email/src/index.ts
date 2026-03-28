/**
 * @boilerplate/shared-email
 *
 * Email utilities with Resend and React Email integration
 */

// Email service
export {
  EmailService,
  type EmailConfig,
  type EmailAttachment,
  type SendEmailOptions,
  type SendRawEmailOptions,
  type EmailResult,
} from './email.service';

// Render utilities
export { renderEmail, renderEmailText, renderEmailBoth } from './utils';

// Re-export templates for convenience
export * from './templates';
