/**
 * Email Header Component
 *
 * Header section for email templates with optional logo
 */

import { Img, Section, Text } from '@react-email/components';

export interface EmailHeaderProps {
  logoUrl?: string;
  title?: string;
}

/**
 * Email header with optional logo and title
 *
 * @example
 * <Header logoUrl="https://example.com/logo.png" title="Welcome!" />
 */
export function Header({ logoUrl, title }: EmailHeaderProps) {
  return (
    <Section style={containerStyle}>
      {logoUrl && <Img src={logoUrl} width="120" height="40" alt="Logo" style={logoStyle} />}
      {title && <Text style={titleStyle}>{title}</Text>}
    </Section>
  );
}

const containerStyle = {
  textAlign: 'center' as const,
  padding: '20px 0',
  borderBottom: '1px solid #e5e7eb',
  marginBottom: '24px',
};

const logoStyle = {
  margin: '0 auto',
};

const titleStyle = {
  fontSize: '24px',
  fontWeight: '700' as const,
  color: '#111827',
  margin: '16px 0 0 0',
};
