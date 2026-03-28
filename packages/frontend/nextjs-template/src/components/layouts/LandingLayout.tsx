'use client';

import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { landingNavItems } from '@/configs/nav-items';
import { themeConfig } from '@/configs/theme-config';
import { LandingNav } from './LandingNav';

interface LandingLayoutProps {
  children: ReactNode;
}

export function LandingLayout({ children }: LandingLayoutProps) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <LandingNav navItems={landingNavItems} />

      <Box component="main" sx={{ flex: 1 }}>
        {children}
      </Box>

      <Box
        component="footer"
        sx={{
          py: 4,
          borderTop: '1px solid var(--mui-palette-divider)',
          bgcolor: 'var(--mui-palette-background-paper)',
        }}
      >
        <Container maxWidth="lg">
          <Typography
            variant="body2"
            align="center"
            sx={{ color: 'var(--mui-palette-text-secondary)' }}
          >
            {`\u00A9 ${new Date().getFullYear()} ${themeConfig.templateName}. All rights reserved.`}
          </Typography>
        </Container>
      </Box>
    </Box>
  );
}
