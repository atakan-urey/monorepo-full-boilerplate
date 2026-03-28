import type { ReactNode } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';

import Box from '@mui/material/Box';

export interface AuthIllustrationWrapperProps {
  /** The illustration content (image, SVG, or any React element) */
  children: ReactNode;
  /** Hide the illustration panel below a specific breakpoint (default: 'md') */
  hideBelow?: 'sm' | 'md' | 'lg';
  /** Whether to show a border on the inline-end side */
  bordered?: boolean;
  /** Additional sx props for the wrapper */
  sx?: SxProps<Theme>;
}

/**
 * Wrapper for the illustration side of split-layout auth pages.
 * Hidden on smaller screens. Typically placed on the left side of the auth form.
 */
export function AuthIllustrationWrapper({
  children,
  hideBelow = 'md',
  bordered = false,
  sx,
}: AuthIllustrationWrapperProps) {
  return (
    <Box
      sx={{
        display: { xs: 'none', [hideBelow]: 'flex' },
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100dvh',
        position: 'relative',
        p: 6,
        ...(bordered && {
          borderInlineEnd: '1px solid',
          borderColor: 'var(--mui-palette-divider)',
        }),
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}
