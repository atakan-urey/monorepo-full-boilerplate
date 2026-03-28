import { useState, useEffect, useCallback, type ReactNode } from 'react';

import { Link as RouterLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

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

import { useSettings, useIsDesktop } from '@boilerplate/shared-frontend/hooks';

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
  const { i18n } = useTranslation();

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
      i18n.changeLanguage(code);
    },
    [i18n],
  );

  const handleDrawerToggle = useCallback(() => {
    setDrawerOpen((prev) => !prev);
  }, []);

  /** Determine whether an href is a hash link or an actual route */
  const isHashLink = (href: string) => href.startsWith('#');

  const defaultLogo = (
    <Typography
      variant="h6"
      component={RouterLink}
      to="/"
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
        currentLanguage={i18n.language}
        onLanguageChange={handleLanguageChange}
      />
      <Button component={RouterLink} to="/login" variant="outlined" size="small" sx={{ ml: 1 }}>
        Login
      </Button>
      <Button component={RouterLink} to="/dashboard" variant="contained" size="small">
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
                  {navItems.map((item) => {
                    const href = item.href ?? '#';

                    if (isHashLink(href) || item.external) {
                      return (
                        <Button
                          key={item.id}
                          component="a"
                          href={href}
                          {...(item.external
                            ? { target: '_blank', rel: 'noopener noreferrer' }
                            : {})}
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
                      );
                    }

                    return (
                      <Button
                        key={item.id}
                        component={RouterLink}
                        to={href}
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
                    );
                  })}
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
          {navItems.map((item) => {
            const href = item.href ?? '#';

            if (isHashLink(href) || item.external) {
              return (
                <ListItemButton
                  key={item.id}
                  component="a"
                  href={href}
                  onClick={handleDrawerToggle}
                >
                  <ListItemText primary={item.label} />
                </ListItemButton>
              );
            }

            return (
              <ListItemButton
                key={item.id}
                component={RouterLink}
                to={href}
                onClick={handleDrawerToggle}
              >
                <ListItemText primary={item.label} />
              </ListItemButton>
            );
          })}
        </List>
        <Divider />
        <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
          <LanguageDropdown
            languages={LANGUAGES}
            currentLanguage={i18n.language}
            onLanguageChange={handleLanguageChange}
          />
          <Button
            component={RouterLink}
            to="/login"
            variant="outlined"
            fullWidth
            onClick={handleDrawerToggle}
          >
            Login
          </Button>
          <Button
            component={RouterLink}
            to="/dashboard"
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
