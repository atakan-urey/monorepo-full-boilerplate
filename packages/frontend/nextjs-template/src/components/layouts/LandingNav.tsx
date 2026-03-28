'use client';

import { useState, useEffect, useCallback, type ReactNode } from 'react';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';

import type { MenuItemData } from '@boilerplate/types';

import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';

import { useSettings } from '@boilerplate/shared-frontend/hooks';
import { useIsDesktop } from '@boilerplate/shared-frontend/hooks';

import { themeConfig } from '@/configs/theme-config';
import { ModeDropdown } from '@boilerplate/shared-frontend/dropdowns';
import { LanguageDropdown } from '@boilerplate/shared-frontend/dropdowns';

// ── Icons ──────────────────────────────────────────────────────────────────

function HamburgerIcon() {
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
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

function CloseIcon() {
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
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

// ── Constants ──────────────────────────────────────────────────────────────

const LANGUAGES = [
  { code: 'tr', label: 'Turkce' },
  { code: 'en', label: 'English' },
];

// ── Props ──────────────────────────────────────────────────────────────────

interface LandingNavProps {
  logo?: ReactNode;
  navItems: MenuItemData[];
  actions?: ReactNode;
}

// ── Component ──────────────────────────────────────────────────────────────

export function LandingNav({ logo, navItems, actions }: LandingNavProps) {
  const { settings, updateSettings } = useSettings();
  const isDesktop = useIsDesktop();
  const params = useParams();
  const router = useRouter();
  const locale = (params['locale'] as string) ?? 'tr';

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleModeChange = useCallback(
    (mode: 'light' | 'dark' | 'system') => {
      updateSettings({ mode });
    },
    [updateSettings],
  );

  const handleLanguageChange = useCallback(
    (code: string) => {
      const currentPath = window.location.pathname;
      const segments = currentPath.split('/');
      if (segments[1]) {
        segments[1] = code;
      }
      router.push(segments.join('/'));
    },
    [router],
  );

  const handleDrawerToggle = useCallback(() => {
    setDrawerOpen((prev) => !prev);
  }, []);

  const defaultLogo = (
    <Typography
      variant="h6"
      component={Link}
      href={`/${locale}`}
      sx={{
        fontWeight: 700,
        textDecoration: 'none',
        color: 'var(--mui-palette-primary-main)',
      }}
    >
      {themeConfig.templateName}
    </Typography>
  );

  const defaultActions = (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <ModeDropdown mode={settings.mode} onModeChange={handleModeChange} />
      <LanguageDropdown
        languages={LANGUAGES}
        currentLanguage={locale}
        onLanguageChange={handleLanguageChange}
      />
      <Button
        component={Link}
        href={`/${locale}/login`}
        variant="outlined"
        size="small"
        sx={{ ml: 1 }}
      >
        Login
      </Button>
      <Button component={Link} href={`/${locale}/dashboard`} variant="contained" size="small">
        Dashboard
      </Button>
    </Box>
  );

  const resolvedActions = actions ?? defaultActions;

  return (
    <>
      <AppBar
        position="fixed"
        elevation={scrolled ? 2 : 0}
        sx={{
          bgcolor: scrolled
            ? 'rgba(var(--mui-palette-background-defaultChannel) / 0.95)'
            : 'transparent',
          ...(scrolled ? { backdropFilter: 'blur(8px)' } : {}),
          borderBottom: scrolled ? '1px solid var(--mui-palette-divider)' : 'none',
          transition: 'all 0.3s ease-in-out',
        }}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ justifyContent: 'space-between' }}>
            {logo ?? defaultLogo}

            {isDesktop ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box component="nav" sx={{ display: 'flex', gap: 0.5 }}>
                  {navItems.map((item) => (
                    <Button
                      key={item.id}
                      component={item.external ? 'a' : Link}
                      href={item.href ?? '#'}
                      {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      sx={{
                        color: 'var(--mui-palette-text-primary)',
                        fontWeight: 500,
                        textTransform: 'none',
                        '&:hover': {
                          color: 'var(--mui-palette-primary-main)',
                        },
                      }}
                    >
                      {item.label}
                    </Button>
                  ))}
                </Box>
                {resolvedActions}
              </Box>
            ) : (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <ModeDropdown mode={settings.mode} onModeChange={handleModeChange} />
                <IconButton onClick={handleDrawerToggle} aria-label="Open navigation menu">
                  <HamburgerIcon />
                </IconButton>
              </Box>
            )}
          </Toolbar>
        </Container>
      </AppBar>

      {/* Spacer to offset fixed AppBar */}
      <Toolbar />

      {/* Mobile drawer */}
      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={handleDrawerToggle}
        sx={{
          '& .MuiDrawer-paper': { width: 280, boxSizing: 'border-box' },
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', p: 1 }}>
          <IconButton onClick={handleDrawerToggle} aria-label="Close navigation menu">
            <CloseIcon />
          </IconButton>
        </Box>
        <List>
          {navItems.map((item) => (
            <ListItemButton
              key={item.id}
              component={item.external ? 'a' : Link}
              href={item.href ?? '#'}
              onClick={handleDrawerToggle}
            >
              <ListItemText primary={item.label} />
            </ListItemButton>
          ))}
        </List>
        <Divider />
        <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
          <LanguageDropdown
            languages={LANGUAGES}
            currentLanguage={locale}
            onLanguageChange={handleLanguageChange}
          />
          <Button
            component={Link}
            href={`/${locale}/login`}
            variant="outlined"
            fullWidth
            onClick={handleDrawerToggle}
          >
            Login
          </Button>
          <Button
            component={Link}
            href={`/${locale}/dashboard`}
            variant="contained"
            fullWidth
            onClick={handleDrawerToggle}
          >
            Dashboard
          </Button>
        </Box>
      </Drawer>
    </>
  );
}
