/**
 * Welcome Email Template
 *
 * Sent to new users after registration
 */

import { Section, Text } from '@react-email/components';
import { Layout } from './components/layout';
import { Header } from './components/header';
import { Footer } from './components/footer';
import { Button } from './components/button';

export interface WelcomeEmailProps {
  username: string;
  loginUrl: string;
  logoUrl?: string;
}

/**
 * Welcome email template for new users
 *
 * @example
 * <WelcomeEmail
 *   username="John"
 *   loginUrl="https://example.com/login"
 *   logoUrl="https://example.com/logo.png"
 * />
 */
export function WelcomeEmail({ username, loginUrl, logoUrl }: WelcomeEmailProps) {
  return (
    <Layout previewText={`Welcome to our platform, ${username}!`}>
      <Header logoUrl={logoUrl} title="Welcome!" />

      <Section style={contentStyle}>
        <Text style={greetingStyle}>Hello {username},</Text>

        <Text style={paragraphStyle}>
          Welcome to our platform! We&apos;re thrilled to have you on board. Your account has been
          successfully created and you&apos;re all set to get started.
        </Text>

        <Text style={paragraphStyle}>
          Click the button below to log in and explore all the features available to you.
        </Text>

        <Section style={buttonContainerStyle}>
          <Button href={loginUrl} variant="primary">
            Log In to Your Account
          </Button>
        </Section>

        <Text style={paragraphStyle}>
          If you have any questions or need assistance, our support team is here to help. Just reply
          to this email and we&apos;ll get back to you as soon as possible.
        </Text>

        <Text style={signatureStyle}>
          Best regards,
          <br />
          The Team
        </Text>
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

const signatureStyle = {
  fontSize: '14px',
  lineHeight: '24px',
  color: '#374151',
  margin: '24px 0 0 0',
};

export default WelcomeEmail;
