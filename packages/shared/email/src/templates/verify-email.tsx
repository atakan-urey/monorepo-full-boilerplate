/**
 * Email Verification Template
 *
 * Sent to users to verify their email address
 */

import { Section, Text, Hr } from '@react-email/components';
import { Layout } from './components/layout';
import { Header } from './components/header';
import { Footer } from './components/footer';
import { Button } from './components/button';

export interface VerifyEmailProps {
  username: string;
  verificationUrl: string;
  expiresIn: string;
  logoUrl?: string;
}

/**
 * Email verification template
 *
 * @example
 * <VerifyEmail
 *   username="John"
 *   verificationUrl="https://example.com/verify?token=abc123"
 *   expiresIn="24 hours"
 * />
 */
export function VerifyEmail({ username, verificationUrl, expiresIn, logoUrl }: VerifyEmailProps) {
  return (
    <Layout previewText="Verify your email address">
      <Header logoUrl={logoUrl} title="Verify Your Email" />

      <Section style={contentStyle}>
        <Text style={greetingStyle}>Hello {username},</Text>

        <Text style={paragraphStyle}>
          Thank you for signing up! To complete your registration, please verify your email address
          by clicking the button below.
        </Text>

        <Section style={buttonContainerStyle}>
          <Button href={verificationUrl} variant="primary">
            Verify Email Address
          </Button>
        </Section>

        <Hr style={dividerStyle} />

        <Text style={warningStyle}>
          This verification link will expire in <strong>{expiresIn}</strong>. If you didn&apos;t
          create an account, you can safely ignore this email.
        </Text>

        <Text style={fallbackStyle}>
          If the button above doesn&apos;t work, copy and paste the following link into your
          browser:
        </Text>

        <Text style={urlStyle}>{verificationUrl}</Text>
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

const warningStyle = {
  fontSize: '13px',
  lineHeight: '20px',
  color: '#6b7280',
  backgroundColor: '#fef3c7',
  padding: '12px 16px',
  borderRadius: '6px',
  margin: '0 0 16px 0',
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

export default VerifyEmail;
