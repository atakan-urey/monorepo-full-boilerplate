'use client';

import { useState, useCallback, useMemo, Fragment, type ReactNode } from 'react';

import { usePathname, useParams } from 'next/navigation';
import Link from 'next/link';

import type { MenuItemData } from '@boilerplate/types';

import Box from '@mui/material/Box';
import Collapse from '@mui/material/Collapse';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

import { useIsDesktop } from '@boilerplate/shared-frontend/hooks';

import { themeConfig } from '@/configs/theme-config';

// ── Constants ──────────────────────────────────────────────────────────────

const DRAWER_FULL_WIDTH = 260;
const DRAWER_COLLAPSED_WIDTH = 68;

// ── Icon mapping (simple SVG placeholders) ─────────────────────────────────

const MENU_ICON_MAP: Record<string, ReactNode> = {
  home: (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  'bar-chart': (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="12" y1="20" x2="12" y2="10" />
      <line x1="18" y1="20" x2="18" y2="4" />
      <line x1="6" y1="20" x2="6" y2="16" />
    </svg>
  ),
  'pie-chart': (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
      <path d="M22 12A10 10 0 0 0 12 2v10z" />
    </svg>
  ),
  'file-text': (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  ),
  users: (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  settings: (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
};

function MenuIcon({ name }: { name: string }) {
  return <>{MENU_ICON_MAP[name] ?? <Box sx={{ width: 20, height: 20 }} />}</>;
}

function ChevronDown() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

function CollapseToggleIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {collapsed ? <polyline points="13 17 18 12 13 7" /> : <polyline points="11 17 6 12 11 7" />}
      <line x1="3" y1="3" x2="3" y2="21" />
    </svg>
  );
}

// ── Props ──────────────────────────────────────────────────────────────────

interface SidebarProps {
  menuItems: MenuItemData[];
  open: boolean;
  onClose: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

// ── Sidebar Component ──────────────────────────────────────────────────────

export function Sidebar({ menuItems, open, onClose, collapsed, onToggleCollapse }: SidebarProps) {
  const isDesktop = useIsDesktop();
  const pathname = usePathname();
  const params = useParams();
  const locale = (params['locale'] as string) ?? '';
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});

  /** Prepend locale to a given href */
  const resolveHref = useCallback(
    (href: string): string => {
      if (!locale) return href;
      if (href.startsWith(`/${locale}`)) return href;
      return `/${locale}${href.startsWith('/') ? '' : '/'}${href}`;
    },
    [locale],
  );

  /** Strip the locale prefix from pathname for matching against menu hrefs */
  const strippedPathname = useMemo(() => {
    if (locale && pathname.startsWith(`/${locale}`)) {
      return pathname.slice(`/${locale}`.length) || '/';
    }
    return pathname;
  }, [locale, pathname]);

  const drawerWidth = collapsed ? DRAWER_COLLAPSED_WIDTH : DRAWER_FULL_WIDTH;

  const isActive = useCallback(
    (item: MenuItemData): boolean => {
      if (!item.href) return false;
      if (item.exactMatch) return strippedPathname === item.href;
      return strippedPathname.startsWith(item.href);
    },
    [strippedPathname],
  );

  const isGroupActive = useCallback(
    (item: MenuItemData): boolean => {
      if (item.children) {
        return item.children.some((child) => isActive(child) || isGroupActive(child));
      }
      return isActive(item);
    },
    [isActive],
  );

  const handleToggleExpand = useCallback((id: string) => {
    setExpandedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const renderMenuItem = (item: MenuItemData, depth: number = 0) => {
    if (item.isSection) {
      if (collapsed) return null;
      return (
        <ListSubheader
          key={item.id}
          sx={{
            bgcolor: 'transparent',
            color: 'var(--mui-palette-text-secondary)',
            fontSize: '0.75rem',
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            lineHeight: '32px',
            px: 3,
            mt: depth === 0 ? 1.5 : 0,
          }}
        >
          {item.label}
        </ListSubheader>
      );
    }

    const hasChildren = item.children && item.children.length > 0;
    const active = isActive(item);
    const groupActive = hasChildren ? isGroupActive(item) : false;
    const expanded = expandedItems[item.id] ?? groupActive;

    const buttonContent = (
      <ListItemButton
        onClick={hasChildren ? () => handleToggleExpand(item.id) : undefined}
        {...(!hasChildren && item.href ? { component: Link, href: resolveHref(item.href) } : {})}
        selected={active}
        sx={{
          borderRadius: 1,
          mx: collapsed ? 0.5 : 1.5,
          mb: 0.5,
          minHeight: 40,
          justifyContent: collapsed ? 'center' : 'flex-start',
          px: collapsed ? 1 : 2,
          pl: collapsed ? 1 : 2 + depth * 2,
          ...(active
            ? {
                bgcolor: 'var(--mui-palette-primary-main)',
                color: 'var(--mui-palette-primary-contrastText)',
                '&:hover': {
                  bgcolor: 'var(--mui-palette-primary-dark)',
                },
                '& .MuiListItemIcon-root': {
                  color: 'var(--mui-palette-primary-contrastText)',
                },
              }
            : {}),
          ...(groupActive && !active
            ? {
                color: 'var(--mui-palette-primary-main)',
                '& .MuiListItemIcon-root': {
                  color: 'var(--mui-palette-primary-main)',
                },
              }
            : {}),
        }}
      >
        {item.icon && (
          <ListItemIcon sx={{ minWidth: collapsed ? 0 : 36, justifyContent: 'center' }}>
            <MenuIcon name={item.icon} />
          </ListItemIcon>
        )}
        {!collapsed && (
          <>
            <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: '0.875rem' }} />
            {hasChildren && (
              <Box
                sx={{
                  display: 'flex',
                  transition: 'transform 0.2s',
                  transform: expanded ? 'rotate(0deg)' : 'rotate(-90deg)',
                }}
              >
                <ChevronDown />
              </Box>
            )}
          </>
        )}
        {collapsed && hasChildren && (
          <Box sx={{ position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)' }}>
            <ChevronRight />
          </Box>
        )}
      </ListItemButton>
    );

    const wrappedButton =
      collapsed && !hasChildren ? (
        <Tooltip key={item.id} title={item.label} placement="right" arrow>
          {buttonContent}
        </Tooltip>
      ) : (
        buttonContent
      );

    return (
      <Fragment key={item.id}>
        {wrappedButton}
        {hasChildren && !collapsed && (
          <Collapse in={expanded} timeout="auto" unmountOnExit>
            <List disablePadding>
              {item.children?.map((child) => renderMenuItem(child, depth + 1))}
            </List>
          </Collapse>
        )}
      </Fragment>
    );
  };

  const drawerContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Logo & collapse toggle */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'space-between',
          px: collapsed ? 1 : 2.5,
          py: 2,
          minHeight: 64,
        }}
      >
        {!collapsed && (
          <Typography
            variant="h6"
            sx={{ fontWeight: 700, color: 'var(--mui-palette-primary-main)' }}
          >
            {themeConfig.templateName}
          </Typography>
        )}
        {isDesktop && (
          <IconButton onClick={onToggleCollapse} size="small">
            <CollapseToggleIcon collapsed={collapsed} />
          </IconButton>
        )}
      </Box>

      {/* Menu items */}
      <List sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', pt: 0 }}>
        {menuItems.map((item) => renderMenuItem(item))}
      </List>
    </Box>
  );

  if (isDesktop) {
    return (
      <Drawer
        variant="permanent"
        open
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          transition: 'width 0.2s ease-in-out',
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            boxSizing: 'border-box',
            borderRight: '1px solid var(--mui-palette-divider)',
            transition: 'width 0.2s ease-in-out',
            overflowX: 'hidden',
          },
        }}
      >
        {drawerContent}
      </Drawer>
    );
  }

  return (
    <Drawer
      variant="temporary"
      open={open}
      onClose={onClose}
      ModalProps={{ keepMounted: true }}
      sx={{
        '& .MuiDrawer-paper': {
          width: DRAWER_FULL_WIDTH,
          boxSizing: 'border-box',
        },
      }}
    >
      {drawerContent}
    </Drawer>
  );
}
