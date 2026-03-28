'use client';

import { useState } from 'react';

import type { FormEvent, ReactNode } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { SxProps, Theme } from '@mui/material/styles';

export interface ComingSoonPageProps {
  /** Page title */
  title?: string;
  /** Page subtitle / description */
  subtitle?: string;
  /** Email input placeholder */
  inputPlaceholder?: string;
  /** Submit button text */
  buttonText?: string;
  /** Illustration element displayed below the form */
  illustration?: ReactNode;
  /** Callback when the notification form is submitted with an email */
  onSubmit?: (email: string) => void;
  /** Additional sx for the root container */
  sx?: SxProps<Theme>;
}

/**
 * Full-page "Coming Soon" component with optional email notification form.
 * Fully prop-driven, no hardcoded text, no framework dependencies.
 */
export function ComingSoonPage({
  title = 'We are launching soon',
  subtitle = "Our website is opening soon. Please register to get notified when it's ready!",
  inputPlaceholder = 'Enter your email',
  buttonText = 'Notify',
  illustration,
  onSubmit,
  sx,
}: ComingSoonPageProps) {
  const [email, setEmail] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (onSubmit && email.trim()) {
      onSubmit(email.trim());
    }
  };

  return (
    <Box
      sx={[
        {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100dvh',
          position: 'relative',
          p: 3,
          overflowX: 'hidden',
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          flexDirection: 'column',
          textAlign: 'center',
        }}
      >
        <Box sx={{ width: { xs: '90vw', sm: 'auto' } }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 3 }}>
            <Typography variant="h4">{title}</Typography>
            <Typography>{subtitle}</Typography>
          </Box>
          {onSubmit !== undefined && (
            <Box component="form" noValidate autoComplete="off" onSubmit={handleSubmit}>
              <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2 }}>
                <TextField
                  autoFocus
                  type="email"
                  placeholder={inputPlaceholder}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  sx={{
                    width: '70%',
                    '& .MuiInputBase-root': { color: 'var(--mui-palette-text-primary)' },
                    '& .MuiOutlinedInput-notchedOutline': {
                      borderColor:
                        'var(--mui-palette-customColors-inputBorder, var(--mui-palette-divider))',
                    },
                    '& .MuiInputBase-root:hover .MuiOutlinedInput-notchedOutline': {
                      borderColor:
                        'var(--mui-palette-action-active, var(--mui-palette-text-secondary))',
                    },
                  }}
                  size="small"
                />
                <Button type="submit" variant="contained">
                  {buttonText}
                </Button>
              </Box>
            </Box>
          )}
        </Box>
        {illustration !== undefined && (
          <Box sx={{ mt: { xs: 5, md: 7, lg: 10 }, maxWidth: '100%' }}>{illustration}</Box>
        )}
      </Box>
    </Box>
  );
}
