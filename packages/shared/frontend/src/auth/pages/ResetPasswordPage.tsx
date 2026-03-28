'use client';

import { useState } from 'react';

import type { ElementType, FormEvent, ReactNode } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { AuthIllustrationWrapper } from './AuthIllustrationWrapper';

export interface ResetPasswordPageProps {
  /** Form submission handler */
  onSubmit: (data: { password: string; confirmPassword: string }) => void | Promise<void>;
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
  passwordLabel?: string;
  passwordPlaceholder?: string;
  confirmPasswordLabel?: string;
  confirmPasswordPlaceholder?: string;
  submitText?: string;
  backToLoginText?: string;
  LinkComponent?: ElementType;
  sx?: SxProps<Theme>;
}

/**
 * Shared reset password page. Prop-driven, no API calls.
 */
export function ResetPasswordPage({
  onSubmit,
  logo,
  loginUrl,
  onBackToLogin,
  illustration,
  variant = 'split',
  bordered = false,
  error,
  isLoading = false,
  title = 'Reset Password',
  subtitle = 'Your new password must be different from previously used passwords',
  passwordLabel = 'New Password',
  passwordPlaceholder,
  confirmPasswordLabel = 'Confirm Password',
  confirmPasswordPlaceholder,
  submitText = 'Set New Password',
  backToLoginText = 'Back to login',
  LinkComponent = 'a',
  sx,
}: ResetPasswordPageProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit({ password, confirmPassword });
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
            label={passwordLabel}
            {...(passwordPlaceholder !== undefined ? { placeholder: passwordPlaceholder } : {})}
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      edge="end"
                      onClick={() => setShowPassword(!showPassword)}
                      onMouseDown={(e) => e.preventDefault()}
                    >
                      <EyeIcon visible={showPassword} />
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />
          <TextField
            fullWidth
            label={confirmPasswordLabel}
            {...(confirmPasswordPlaceholder !== undefined
              ? { placeholder: confirmPasswordPlaceholder }
              : {})}
            type={showConfirmPassword ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      edge="end"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      onMouseDown={(e) => e.preventDefault()}
                    >
                      <EyeIcon visible={showConfirmPassword} />
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />

          <Button fullWidth variant="contained" type="submit" disabled={isLoading}>
            {isLoading ? 'Resetting...' : submitText}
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

function EyeIcon({ visible }: { visible: boolean }) {
  if (visible) {
    return (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    );
  }
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
