/**
 * Email Button Component
 *
 * A styled button component for email templates
 */

import { Button as EmailButton } from '@react-email/components';

export interface EmailButtonProps {
  href: string;
  children: React.ReactNode;
  variant?: 'primary' | 'secondary';
}

/**
 * Styled button for email templates
 *
 * @example
 * <Button href="https://example.com/login" variant="primary">
 *   Login Now
 * </Button>
 */
export function Button({ href, children, variant = 'primary' }: EmailButtonProps) {
  const baseStyles = {
    borderRadius: '6px',
    fontSize: '16px',
    fontWeight: '600' as const,
    textDecoration: 'none',
    textAlign: 'center' as const,
    display: 'inline-block',
    padding: '12px 24px',
  };

  const variantStyles = {
    primary: {
      backgroundColor: '#2563eb',
      color: '#ffffff',
    },
    secondary: {
      backgroundColor: '#f3f4f6',
      color: '#374151',
      border: '1px solid #d1d5db',
    },
  };

  return (
    <EmailButton
      href={href}
      style={{
        ...baseStyles,
        ...variantStyles[variant],
      }}
    >
      {children}
    </EmailButton>
  );
}
