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

import type { SocialProvider } from './LoginPage';

import { AuthIllustrationWrapper } from './AuthIllustrationWrapper';

export interface RegisterPageProps {
  /** Form submission handler */
  onSubmit: (data: {
    name: string;
    email: string;
    password: string;
    agreedToTerms: boolean;
  }) => void | Promise<void>;
  /** Logo element */
  logo?: ReactNode;
  /** URL/path to login page */
  loginUrl?: string;
  /** Callback for "Sign in" click */
  onLogin?: () => void;
  /** URL/path to terms page */
  termsUrl?: string;
  /** Social login providers */
  socialProviders?: SocialProvider[];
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
  nameLabel?: string;
  namePlaceholder?: string;
  emailLabel?: string;
  emailPlaceholder?: string;
  passwordLabel?: string;
  passwordPlaceholder?: string;
  termsLabel?: string;
  termsLinkText?: string;
  submitText?: string;
  existingUserText?: string;
  loginText?: string;
  dividerText?: string;
  LinkComponent?: ElementType;
  sx?: SxProps<Theme>;
}

/**
 * Shared registration page component. Prop-driven, no API calls.
 */
export function RegisterPage({
  onSubmit,
  logo,
  loginUrl,
  onLogin,
  termsUrl,
  socialProviders,
  illustration,
  variant = 'split',
  bordered = false,
  error,
  isLoading = false,
  title = 'Adventure starts here',
  subtitle = 'Make your app management easy and fun!',
  nameLabel = 'Name',
  namePlaceholder = 'Enter your name',
  emailLabel = 'Email',
  emailPlaceholder = 'Enter your email',
  passwordLabel = 'Password',
  passwordPlaceholder,
  termsLabel = 'I agree to',
  termsLinkText = 'privacy policy & terms',
  submitText = 'Sign Up',
  existingUserText = 'Already have an account?',
  loginText = 'Sign in instead',
  dividerText = 'or',
  LinkComponent = 'a',
  sx,
}: RegisterPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit({ name, email, password, agreedToTerms });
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
            label={nameLabel}
            placeholder={namePlaceholder}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <TextField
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
                      {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />

          <FormControlLabel
            control={
              <Checkbox
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
              />
            }
            label={
              <>
                <span>{termsLabel} </span>
                {termsUrl ? (
                  <Typography
                    component={LinkComponent}
                    href={termsUrl}
                    sx={{ textDecoration: 'none', color: 'var(--mui-palette-primary-main)' }}
                  >
                    {termsLinkText}
                  </Typography>
                ) : (
                  <Typography component="span" sx={{ color: 'var(--mui-palette-primary-main)' }}>
                    {termsLinkText}
                  </Typography>
                )}
              </>
            }
          />

          <Button fullWidth variant="contained" type="submit" disabled={isLoading}>
            {isLoading ? 'Signing up...' : submitText}
          </Button>

          {(loginUrl || onLogin) && (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 1 }}>
              <Typography>{existingUserText}</Typography>
              <Typography
                component={loginUrl ? LinkComponent : 'span'}
                {...(loginUrl ? { href: loginUrl } : {})}
                sx={{
                  cursor: 'pointer',
                  textDecoration: 'none',
                  color: 'var(--mui-palette-primary-main)',
                }}
                onClick={onLogin}
              >
                {loginText}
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

function EyeIcon() {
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

function EyeOffIcon() {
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
