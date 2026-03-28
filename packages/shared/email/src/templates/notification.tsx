/**
 * Notification Email Template
 *
 * Generic notification email for various alerts and updates
 */

import { Section, Text } from '@react-email/components';
import { Layout } from './components/layout';
import { Header } from './components/header';
import { Footer } from './components/footer';
import { Button } from './components/button';

export interface NotificationEmailProps {
  title: string;
  message: string;
  actionUrl?: string;
  actionLabel?: string;
  logoUrl?: string;
}

/**
 * Generic notification email template
 *
 * @example
 * <NotificationEmail
 *   title="New Activity"
 *   message="Someone commented on your post."
 *   actionUrl="https://example.com/post/123"
 *   actionLabel="View Comment"
 * />
 */
export function NotificationEmail({
  title,
  message,
  actionUrl,
  actionLabel = 'View Details',
  logoUrl,
}: NotificationEmailProps) {
  return (
    <Layout previewText={title}>
      <Header logoUrl={logoUrl} title={title} />

      <Section style={contentStyle}>
        <Text style={messageStyle}>{message}</Text>

        {actionUrl && (
          <Section style={buttonContainerStyle}>
            <Button href={actionUrl} variant="primary">
              {actionLabel}
            </Button>
          </Section>
        )}

        <Text style={footerTextStyle}>
          You received this email because you have notifications enabled. You can manage your
          notification preferences in your account settings.
        </Text>
      </Section>

      <Footer companyName="Our Company" />
    </Layout>
  );
}

const contentStyle = {
  padding: '0 24px',
};

const messageStyle = {
  fontSize: '14px',
  lineHeight: '24px',
  color: '#374151',
  margin: '0 0 16px 0',
};

const buttonContainerStyle = {
  textAlign: 'center' as const,
  margin: '24px 0',
};

const footerTextStyle = {
  fontSize: '12px',
  lineHeight: '20px',
  color: '#9ca3af',
  margin: '24px 0 0 0',
  textAlign: 'center' as const,
};

export default NotificationEmail;
