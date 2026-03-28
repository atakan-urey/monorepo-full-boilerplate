'use client';

import { useState } from 'react';

import type { ElementType, FormEvent, ReactNode } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { AuthIllustrationWrapper } from './AuthIllustrationWrapper';

export interface ForgotPasswordPageProps {
  /** Form submission handler */
  onSubmit: (email: string) => void | Promise<void>;
  /** Logo element */
  logo?: ReactNode;
  /** URL/path to login page */
  loginUrl?: string;
  /** Callback for back to login */
  onBackToLogin?: () => void;
  /** Illustration for split layout */
  illustration?: ReactNode;
  /** Layout variant */
  variant?: 'split' | 'centered';
  /** Bordered illustration */
  bordered?: boolean;
  /** Error message */
  error?: string | null;
  /** Loading state */
  isLoading?: boolean;

  // i18n
  title?: string;
  subtitle?: string;
  emailLabel?: string;
  emailPlaceholder?: string;
  submitText?: string;
  backToLoginText?: string;
  LinkComponent?: ElementType;
  sx?: SxProps<Theme>;
}

/**
 * Shared forgot password page. Prop-driven, no API calls.
 */
export function ForgotPasswordPage({
  onSubmit,
  logo,
  loginUrl,
  onBackToLogin,
  illustration,
  variant = 'split',
  bordered = false,
  error,
  isLoading = false,
  title = 'Forgot Password',
  subtitle = "Enter your email and we'll send you instructions to reset your password",
  emailLabel = 'Email',
  emailPlaceholder = 'Enter your email',
  submitText = 'Send Reset Link',
  backToLoginText = 'Back to login',
  LinkComponent = 'a',
  sx,
}: ForgotPasswordPageProps) {
  const [email, setEmail] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(email);
  };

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
          <Typography sx={{ color: 'var(--mui-palette-text-secondary)' }}>{subtitle}</Typography>
        </Box>

        {error && (
          <Typography color="error" variant="body2" sx={{ mb: 3 }}>
            {error}
          </Typography>
        )}

        <Box
          component="form"
          noValidate
          onSubmit={handleSubmit}
          sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}
        >
          <TextField
            autoFocus
            fullWidth
            type="email"
            label={emailLabel}
            placeholder={emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <Button fullWidth variant="contained" type="submit" disabled={isLoading}>
            {isLoading ? 'Sending...' : submitText}
          </Button>

          {(loginUrl || onBackToLogin) && (
            <Typography
              component={loginUrl ? LinkComponent : 'span'}
              {...(loginUrl ? { href: loginUrl } : {})}
              sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 0.5,
                cursor: 'pointer',
                textDecoration: 'none',
                color: 'var(--mui-palette-primary-main)',
              }}
              onClick={onBackToLogin}
            >
              {backToLoginText}
            </Typography>
          )}
        </Box>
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
