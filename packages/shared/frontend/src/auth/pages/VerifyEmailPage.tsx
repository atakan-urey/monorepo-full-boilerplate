import type { ElementType, ReactNode } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { AuthIllustrationWrapper } from './AuthIllustrationWrapper';

export type VerifyEmailStatus = 'pending' | 'sent' | 'verified' | 'error';

export interface VerifyEmailPageProps {
  /** Current verification status */
  status: VerifyEmailStatus;
  /** Callback to resend verification email */
  onResend?: () => void | Promise<void>;
  /** Callback for "Skip for now" button */
  onSkip?: () => void;
  /** URL/path to login page */
  loginUrl?: string;
  /** Logo element */
  logo?: ReactNode;
  /** Illustration for split layout */
  illustration?: ReactNode;
  /** Layout variant */
  variant?: 'split' | 'centered';
  /** Bordered illustration */
  bordered?: boolean;
  /** The masked email address to display */
  email?: string;
  /** Loading state for resend */
  isLoading?: boolean;

  // i18n
  title?: string;
  subtitle?: string;
  skipText?: string;
  resendPromptText?: string;
  resendText?: string;
  LinkComponent?: ElementType;
  sx?: SxProps<Theme>;
}

/**
 * Shared verify email page. Prop-driven, no API calls.
 */
export function VerifyEmailPage({
  status,
  onResend,
  onSkip,
  loginUrl,
  logo,
  illustration,
  variant = 'split',
  bordered = false,
  email,
  isLoading = false,
  title = 'Verify your email',
  subtitle = 'Account activation link sent to your email address:',
  skipText = 'Skip For Now',
  resendPromptText = "Didn't get the mail?",
  resendText = 'Resend',
  LinkComponent = 'a',
  sx,
}: VerifyEmailPageProps) {
  const _status = status; // reserved for future use (showing different UI per status)
  void _status;

  const formContent = (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100%',
        bgcolor: 'var(--mui-palette-background-paper)',
        p: { xs: 3, md: 6 },
        ...(variant === 'split'
          ? { minWidth: { md: 480 }, width: { xs: '100%', md: 480 } }
          : { width: '100%', maxWidth: 480, mx: 'auto' }),
      }}
    >
      <Box sx={{ width: '100%', maxWidth: 400 }}>
        {logo && <Box sx={{ mb: 6 }}>{logo}</Box>}

        <Box sx={{ mb: 6 }}>
          <Typography variant="h4" sx={{ mb: 1 }}>
            {title}
          </Typography>
          <Typography sx={{ color: 'var(--mui-palette-text-secondary)' }}>
            {subtitle}{' '}
            {email && (
              <Typography
                component="span"
                sx={{ fontWeight: 600, color: 'var(--mui-palette-text-primary)' }}
              >
                {email}
              </Typography>
            )}
          </Typography>
        </Box>

        {(onSkip || loginUrl) && (
          <Button
            fullWidth
            variant="contained"
            sx={{ mb: 5 }}
            onClick={onSkip}
            {...(loginUrl && !onSkip ? { component: LinkComponent, href: loginUrl } : {})}
          >
            {skipText}
          </Button>
        )}

        {onResend && (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 1 }}>
            <Typography>{resendPromptText}</Typography>
            <Typography
              component="span"
              sx={{
                cursor: isLoading ? 'default' : 'pointer',
                color: 'var(--mui-palette-primary-main)',
              }}
              onClick={isLoading ? undefined : onResend}
            >
              {isLoading ? 'Sending...' : resendText}
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );

  if (variant === 'centered') {
    return (
      <Box
        sx={{
          display: 'flex',
          minHeight: '100dvh',
          justifyContent: 'center',
          alignItems: 'center',
          ...sx,
        }}
      >
        {formContent}
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', minHeight: '100dvh', ...sx }}>
      {illustration && (
        <AuthIllustrationWrapper bordered={bordered}>{illustration}</AuthIllustrationWrapper>
      )}
      {formContent}
    </Box>
  );
}
