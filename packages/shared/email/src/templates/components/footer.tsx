/**
 * Email Footer Component
 *
 * Footer section for email templates
 */

import { Link, Section, Text } from '@react-email/components';

export interface EmailFooterProps {
  companyName?: string;
  address?: string;
  unsubscribeUrl?: string;
}

/**
 * Email footer with company info and optional unsubscribe link
 *
 * @example
 * <Footer
 *   companyName="Acme Inc."
 *   address="123 Main St, City, Country"
 *   unsubscribeUrl="https://example.com/unsubscribe"
 * />
 */
export function Footer({ companyName = 'Our Company', address, unsubscribeUrl }: EmailFooterProps) {
  return (
    <Section style={containerStyle}>
      <Text style={companyStyle}>{companyName}</Text>
      {address && <Text style={addressStyle}>{address}</Text>}
      {unsubscribeUrl && (
        <Text style={unsubscribeStyle}>
          <Link href={unsubscribeUrl} style={linkStyle}>
            Unsubscribe
          </Link>
        </Text>
      )}
      <Text style={copyrightStyle}>
        &copy; {new Date().getFullYear()} {companyName}. All rights reserved.
      </Text>
    </Section>
  );
}

const containerStyle = {
  textAlign: 'center' as const,
  padding: '24px 0',
  borderTop: '1px solid #e5e7eb',
  marginTop: '24px',
};

const companyStyle = {
  fontSize: '14px',
  fontWeight: '600' as const,
  color: '#374151',
  margin: '0 0 8px 0',
};

const addressStyle = {
  fontSize: '12px',
  color: '#6b7280',
  margin: '0 0 8px 0',
};

const unsubscribeStyle = {
  fontSize: '12px',
  margin: '0 0 8px 0',
};

const linkStyle = {
  color: '#2563eb',
  textDecoration: 'underline',
};

const copyrightStyle = {
  fontSize: '11px',
  color: '#9ca3af',
  margin: '0',
};
