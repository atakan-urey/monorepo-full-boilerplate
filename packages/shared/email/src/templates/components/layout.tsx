/**
 * Email Layout Component
 *
 * Base layout wrapper for email templates
 */

import { Body, Container, Head, Html, Preview } from '@react-email/components';

export interface EmailLayoutProps {
  children: React.ReactNode;
  previewText?: string;
}

/**
 * Base layout for all email templates
 *
 * @example
 * <Layout previewText="Welcome to our platform">
 *   <Header title="Welcome!" />
 *   <Text>Your email content here...</Text>
 *   <Footer companyName="Acme Inc." />
 * </Layout>
 */
export function Layout({ children, previewText }: EmailLayoutProps) {
  return (
    <Html>
      <Head />
      {previewText && <Preview>{previewText}</Preview>}
      <Body style={bodyStyle}>
        <Container style={containerStyle}>{children}</Container>
      </Body>
    </Html>
  );
}

const bodyStyle = {
  backgroundColor: '#f9fafb',
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Ubuntu, sans-serif',
  margin: '0',
  padding: '0',
};

const containerStyle = {
  backgroundColor: '#ffffff',
  margin: '40px auto',
  padding: '24px',
  borderRadius: '8px',
  maxWidth: '600px',
  border: '1px solid #e5e7eb',
};
