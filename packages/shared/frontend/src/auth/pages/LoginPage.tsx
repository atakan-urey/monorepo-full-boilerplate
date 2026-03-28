'use client';

import { useState } from 'react';

import type { ElementType, FormEvent, ReactNode } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { AuthIllustrationWrapper } from './AuthIllustrationWrapper';

export interface SocialProvider {
  /** Unique key */
  key: string;
  /** Display label */
  label: string;
  /** Icon element (MUI Icon, custom SVG, or img tag) */
  icon: ReactNode;
  /** Callback when clicked */
  onClick: () => void;
}

export interface LoginPageProps {
  /** Form submission handler. Receives email and password */
  onSubmit: (data: {
    email: string;
    password: string;
    rememberMe: boolean;
  }) => void | Promise<void>;
  /** Logo element displayed at the top */
  logo?: ReactNode;
  /** URL/path for "Forgot password?" link */
  forgotPasswordUrl?: string;
  /** Callback for "Forgot password?" click (alternative to URL) */
  onForgotPassword?: () => void;
  /** URL/path for "Create an account" link */
  registerUrl?: string;
  /** Callback for "Create account" click */
  onRegister?: () => void;
  /** Social login providers */
  socialProviders?: SocialProvider[];
  /** Illustration element for split layout */
  illustration?: ReactNode;
  /** Layout variant */
  variant?: 'split' | 'centered';
  /** Show bordered illustration panel */
  bordered?: boolean;
  /** Error message to display */
  error?: string | null;
  /** Loading state */
  isLoading?: boolean;
  /** Default email value */
  defaultEmail?: string;
  /** Default password value */
  defaultPassword?: string;

  // i18n text props
  /** Page title */
  title?: string;
  /** Page subtitle */
  subtitle?: string;
  /** Email field label */
  emailLabel?: string;
  /** Email field placeholder */
  emailPlaceholder?: string;
  /** Password field label */
  passwordLabel?: string;
  /** Password field placeholder */
  passwordPlaceholder?: string;
  /** Remember me label */
  rememberMeLabel?: string;
  /** Forgot password text */
  forgotPasswordText?: string;
  /** Submit button text */
  submitText?: string;
  /** "New to platform?" text */
  newUserText?: string;
  /** "Create account" link text */
  registerText?: string;
  /** Divider text (between form and social) */
  dividerText?: string;
  /** Link component for navigation (e.g. Next.js Link) */
  LinkComponent?: ElementType;
  /** Additional sx for root container */
  sx?: SxProps<Theme>;
}

/**
 * Shared login page component. Fully prop-driven, no API calls.
 * Supports split (illustration + form) and centered layouts.
 */
export function LoginPage({
  onSubmit,
  logo,
  forgotPasswordUrl,
  onForgotPassword,
  registerUrl,
  onRegister,
  socialProviders,
  illustration,
  variant = 'split',
  bordered = false,
  error,
  isLoading = false,
  defaultEmail = '',
  defaultPassword = '',
  title = 'Welcome back!',
  subtitle = 'Please sign in to your account',
  emailLabel = 'Email',
  emailPlaceholder = 'Enter your email',
  passwordLabel = 'Password',
  passwordPlaceholder,
  rememberMeLabel = 'Remember me',
  forgotPasswordText = 'Forgot password?',
  submitText = 'Sign In',
  newUserText = 'New on our platform?',
  registerText = 'Create an account',
  dividerText = 'or',
  LinkComponent = 'a',
  sx,
}: LoginPageProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState(defaultPassword);
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit({ email, password, rememberMe });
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
          <TextField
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
                      {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />

          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1,
            }}
          >
            <FormControlLabel
              control={
                <Checkbox checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
              }
              label={rememberMeLabel}
            />
            {(forgotPasswordUrl || onForgotPassword) && (
              <Typography
                component={forgotPasswordUrl ? LinkComponent : 'span'}
                {...(forgotPasswordUrl ? { href: forgotPasswordUrl } : {})}
                sx={{
                  cursor: 'pointer',
                  textDecoration: 'none',
                  color: 'var(--mui-palette-primary-main)',
                }}
                onClick={onForgotPassword}
              >
                {forgotPasswordText}
              </Typography>
            )}
          </Box>

          <Button fullWidth variant="contained" type="submit" disabled={isLoading}>
            {isLoading ? 'Signing in...' : submitText}
          </Button>

          {(registerUrl || onRegister) && (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 1 }}>
              <Typography>{newUserText}</Typography>
              <Typography
                component={registerUrl ? LinkComponent : 'span'}
                {...(registerUrl ? { href: registerUrl } : {})}
                sx={{
                  cursor: 'pointer',
                  textDecoration: 'none',
                  color: 'var(--mui-palette-primary-main)',
                }}
                onClick={onRegister}
              >
                {registerText}
              </Typography>
            </Box>
          )}

          {socialProviders && socialProviders.length > 0 && (
            <>
              <Divider>{dividerText}</Divider>
              <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                {socialProviders.map((provider) => (
                  <IconButton key={provider.key} onClick={provider.onClick} title={provider.label}>
                    {provider.icon}
                  </IconButton>
                ))}
              </Box>
            </>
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

// Simple SVG eye icons (no tabler dependency)
function VisibilityIcon() {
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

function VisibilityOffIcon() {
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
