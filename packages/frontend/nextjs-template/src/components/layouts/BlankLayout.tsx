'use client';

import type { ReactNode } from 'react';

import Box from '@mui/material/Box';

interface BlankLayoutProps {
  children: ReactNode;
}

export function BlankLayout({ children }: BlankLayoutProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
      }}
    >
      {children}
    </Box>
  );
}
