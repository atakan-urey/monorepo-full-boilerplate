'use client';

import { useState, useRef, useCallback } from 'react';

import type { ClipboardEvent, ElementType, FormEvent, KeyboardEvent, ReactNode } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { AuthIllustrationWrapper } from './AuthIllustrationWrapper';

export interface TwoStepPageProps {
  /** Submission handler with the entered code */
  onSubmit: (code: string) => void | Promise<void>;
  /** Callback to resend verification code */
  onResend?: () => void | Promise<void>;
  /** Number of digits in the code */
  codeLength?: 4 | 6;
  /** Verification method label */
  method?: 'app' | 'sms' | 'email';
  /** Masked contact info (e.g. ******1234) */
  maskedContact?: string;
  /** Logo element */
  logo?: ReactNode;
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
  codePromptText?: string;
  submitText?: string;
  resendPromptText?: string;
  resendText?: string;
  LinkComponent?: ElementType;
  sx?: SxProps<Theme>;
}

/**
 * Shared two-step verification page. Uses native inputs (no input-otp dependency).
 */
export function TwoStepPage({
  onSubmit,
  onResend,
  codeLength = 6,
  maskedContact,
  logo,
  illustration,
  variant = 'split',
  bordered = false,
  error,
  isLoading = false,
  title = 'Two Step Verification',
  subtitle = 'We sent a verification code to your mobile. Enter the code from the mobile in the field below.',
  codePromptText,
  submitText = 'Verify my account',
  resendPromptText = "Didn't get the code?",
  resendText = 'Resend',
  sx,
}: TwoStepPageProps) {
  const [digits, setDigits] = useState<string[]>(Array(codeLength).fill(''));
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const defaultCodePrompt = `Type your ${codeLength} digit security code`;
  const displayCodePrompt = codePromptText ?? defaultCodePrompt;

  const handleChange = useCallback(
    (index: number, value: string) => {
      // Only allow digits
      const digit = value.replace(/\D/g, '').slice(-1);
      const newDigits = [...digits];
      newDigits[index] = digit;
      setDigits(newDigits);

      // Auto-focus next
      if (digit && index < codeLength - 1) {
        inputRefs.current[index + 1]?.focus();
      }
    },
    [digits, codeLength],
  );

  const handleKeyDown = useCallback(
    (index: number, e: KeyboardEvent) => {
      if (e.key === 'Backspace' && !digits[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    },
    [digits],
  );

  const handlePaste = useCallback(
    (e: ClipboardEvent) => {
      e.preventDefault();
      const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, codeLength);
      const newDigits = [...digits];
      for (let i = 0; i < pasted.length; i++) {
        const char = pasted[i];
        if (char !== undefined) {
          newDigits[i] = char;
        }
      }
      setDigits(newDigits);
      // Focus the last filled or next empty
      const focusIndex = Math.min(pasted.length, codeLength - 1);
      inputRefs.current[focusIndex]?.focus();
    },
    [digits, codeLength],
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const code = digits.join('');
    if (code.length === codeLength) {
      onSubmit(code);
    }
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
          {maskedContact && (
            <Typography sx={{ fontWeight: 600, mt: 1, color: 'var(--mui-palette-text-primary)' }}>
              {maskedContact}
            </Typography>
          )}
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
          <Box>
            <Typography variant="body2" sx={{ mb: 2 }}>
              {displayCodePrompt}
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'space-between' }}>
              {Array.from({ length: codeLength }).map((_, i) => (
                <TextField
                  key={i}
                  inputRef={(el: HTMLInputElement | null) => {
                    inputRefs.current[i] = el;
                  }}
                  value={digits[i]}
                  onChange={(e) => handleChange(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  onPaste={i === 0 ? handlePaste : undefined}
                  slotProps={{
                    input: {
                      sx: {
                        textAlign: 'center',
                        fontSize: '1.5rem',
                        width: 48,
                        height: 48,
                        p: 0,
                      },
                    },
                    htmlInput: {
                      maxLength: 1,
                      inputMode: 'numeric',
                      pattern: '[0-9]*',
                      style: { textAlign: 'center' },
                    },
                  }}
                />
              ))}
            </Box>
          </Box>

          <Button
            fullWidth
            variant="contained"
            type="submit"
            disabled={isLoading || digits.join('').length < codeLength}
          >
            {isLoading ? 'Verifying...' : submitText}
          </Button>

          {onResend && (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 1 }}>
              <Typography>{resendPromptText}</Typography>
              <Typography
                component="span"
                sx={{ cursor: 'pointer', color: 'var(--mui-palette-primary-main)' }}
                onClick={onResend}
              >
                {resendText}
              </Typography>
            </Box>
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
