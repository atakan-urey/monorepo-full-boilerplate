/**
 * Password Reset Email Template
 *
 * Sent to users when they request a password reset
 */

import { Section, Text, Hr } from '@react-email/components';
import { Layout } from './components/layout';
import { Header } from './components/header';
import { Footer } from './components/footer';
import { Button } from './components/button';

export interface ResetPasswordProps {
  username: string;
  resetUrl: string;
  expiresIn: string;
  logoUrl?: string;
}

/**
 * Password reset email template
 *
 * @example
 * <ResetPassword
 *   username="John"
 *   resetUrl="https://example.com/reset?token=abc123"
 *   expiresIn="1 hour"
 * />
 */
export function ResetPassword({ username, resetUrl, expiresIn, logoUrl }: ResetPasswordProps) {
  return (
    <Layout previewText="Reset your password">
      <Header logoUrl={logoUrl} title="Reset Your Password" />

      <Section style={contentStyle}>
        <Text style={greetingStyle}>Hello {username},</Text>

        <Text style={paragraphStyle}>
          We received a request to reset your password. Click the button below to create a new
          password for your account.
        </Text>

        <Section style={buttonContainerStyle}>
          <Button href={resetUrl} variant="primary">
            Reset Password
          </Button>
        </Section>

        <Hr style={dividerStyle} />

        <Section style={securityBoxStyle}>
          <Text style={securityTitleStyle}>Security Notice</Text>
          <Text style={securityTextStyle}>
            This password reset link will expire in <strong>{expiresIn}</strong>.
          </Text>
          <Text style={securityTextStyle}>
            If you didn&apos;t request this password reset, please ignore this email or contact
            support if you have concerns about your account security.
          </Text>
        </Section>

        <Text style={fallbackStyle}>
          If the button above doesn&apos;t work, copy and paste the following link into your
          browser:
        </Text>

        <Text style={urlStyle}>{resetUrl}</Text>
      </Section>

      <Footer companyName="Our Company" />
    </Layout>
  );
}

const contentStyle = {
  padding: '0 24px',
};

const greetingStyle = {
  fontSize: '18px',
  fontWeight: '600' as const,
  color: '#111827',
  margin: '0 0 16px 0',
};

const paragraphStyle = {
  fontSize: '14px',
  lineHeight: '24px',
  color: '#374151',
  margin: '0 0 16px 0',
};

const buttonContainerStyle = {
  textAlign: 'center' as const,
  margin: '24px 0',
};

const dividerStyle = {
  borderColor: '#e5e7eb',
  margin: '24px 0',
};

const securityBoxStyle = {
  backgroundColor: '#fef2f2',
  padding: '16px',
  borderRadius: '6px',
  borderLeft: '4px solid #ef4444',
  marginBottom: '16px',
};

const securityTitleStyle = {
  fontSize: '14px',
  fontWeight: '600' as const,
  color: '#991b1b',
  margin: '0 0 8px 0',
};

const securityTextStyle = {
  fontSize: '13px',
  lineHeight: '20px',
  color: '#7f1d1d',
  margin: '0 0 8px 0',
};

const fallbackStyle = {
  fontSize: '12px',
  color: '#6b7280',
  margin: '0 0 8px 0',
};

const urlStyle = {
  fontSize: '12px',
  color: '#2563eb',
  wordBreak: 'break-all' as const,
  margin: '0',
};

export default ResetPassword;
