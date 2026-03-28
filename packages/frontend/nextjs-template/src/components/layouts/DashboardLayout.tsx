'use client';

import { useState, useCallback, type ReactNode } from 'react';

import { useParams, useRouter } from 'next/navigation';

import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';

import { useSettings } from '@boilerplate/shared-frontend/hooks';
import { useIsDesktop } from '@boilerplate/shared-frontend/hooks';
import { ModeDropdown } from '@boilerplate/shared-frontend/dropdowns';
import { LanguageDropdown } from '@boilerplate/shared-frontend/dropdowns';
import { UserDropdown } from '@boilerplate/shared-frontend/dropdowns';

import { themeConfig } from '@/configs/theme-config';
import { dashboardMenuItems } from '@/configs/menu-items';
import { Sidebar } from './Sidebar';

// ── Icons ────────────────────────────────────────────────────────────────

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

// ── Constants ──────────────────────────────────────────────────────────────

const DRAWER_FULL_WIDTH = 260;
const DRAWER_COLLAPSED_WIDTH = 68;

const LANGUAGES = [
  { code: 'tr', label: 'Turkce' },
  { code: 'en', label: 'English' },
];

// ── Props ──────────────────────────────────────────────────────────────────

interface DashboardLayoutProps {
  children: ReactNode;
}

// ── Component ──────────────────────────────────────────────────────────────

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const { settings, updateSettings } = useSettings();
  const isDesktop = useIsDesktop();
  const params = useParams();
  const router = useRouter();
  const locale = (params['locale'] as string) ?? 'tr';

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const collapsed = settings.layout === 'collapsed';

  const handleToggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => !prev);
  }, []);

  const handleCloseSidebar = useCallback(() => {
    setSidebarOpen(false);
  }, []);

  const handleToggleCollapse = useCallback(() => {
    updateSettings({
      layout: collapsed ? 'vertical' : 'collapsed',
    });
  }, [collapsed, updateSettings]);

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

  const drawerWidth = isDesktop ? (collapsed ? DRAWER_COLLAPSED_WIDTH : DRAWER_FULL_WIDTH) : 0;

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar
        menuItems={dashboardMenuItems}
        open={sidebarOpen}
        onClose={handleCloseSidebar}
        collapsed={isDesktop ? collapsed : false}
        onToggleCollapse={handleToggleCollapse}
      />

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
          width: `calc(100% - ${drawerWidth}px)`,
          transition: 'width 0.2s ease-in-out',
        }}
      >
        {/* Header */}
        <AppBar
          position={themeConfig.navbar.type === 'fixed' ? 'sticky' : 'static'}
          elevation={0}
          sx={{
            bgcolor: themeConfig.navbar.blur
              ? 'rgba(var(--mui-palette-background-defaultChannel) / 0.88)'
              : 'var(--mui-palette-background-default)',
            ...(themeConfig.navbar.blur ? { backdropFilter: 'blur(8px)' } : {}),
            borderBottom: '1px solid var(--mui-palette-divider)',
          }}
        >
          <Toolbar sx={{ gap: 1 }}>
            {!isDesktop && (
              <IconButton onClick={handleToggleSidebar} edge="start" aria-label="Toggle sidebar">
                <HamburgerIcon />
              </IconButton>
            )}

            <Box sx={{ flexGrow: 1 }} />

            <ModeDropdown mode={settings.mode} onModeChange={handleModeChange} />
            <LanguageDropdown
              languages={LANGUAGES}
              currentLanguage={locale}
              onLanguageChange={handleLanguageChange}
            />
            <UserDropdown
              userName="John Doe"
              userEmail="john@example.com"
              onLogout={() => router.push(`/${locale}/login`)}
            />
          </Toolbar>
        </AppBar>

        {/* Content */}
        <Box
          sx={{
            flex: 1,
            p: `${themeConfig.layoutPadding}px`,
          }}
        >
          {children}
        </Box>

        {/* Footer */}
        <Box
          component="footer"
          sx={{
            py: 2,
            px: 3,
            borderTop: '1px solid var(--mui-palette-divider)',
            textAlign: 'center',
          }}
        >
          <Typography variant="body2" sx={{ color: 'var(--mui-palette-text-secondary)' }}>
            {`\u00A9 ${new Date().getFullYear()} ${themeConfig.templateName}. All rights reserved.`}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
