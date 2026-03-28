'use client';

import { useRef, useState } from 'react';

import type { ReactNode } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';

import type { ThemeMode } from '@boilerplate/types';

import Box from '@mui/material/Box';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import Fade from '@mui/material/Fade';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import Paper from '@mui/material/Paper';
import Popper from '@mui/material/Popper';
import Tooltip from '@mui/material/Tooltip';

// ── Default icon SVGs ──────────────────────────────────────────────────────

function SunIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function LaptopIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="4" width="18" height="12" rx="2" ry="2" />
      <line x1="2" y1="20" x2="22" y2="20" />
    </svg>
  );
}

// ── Types ──────────────────────────────────────────────────────────────────

export interface ModeDropdownProps {
  /** Current theme mode */
  mode: ThemeMode;
  /** Callback when theme mode changes */
  onModeChange: (mode: ThemeMode) => void;
  /** Label for light mode option */
  lightLabel?: string;
  /** Label for dark mode option */
  darkLabel?: string;
  /** Label for system mode option */
  systemLabel?: string;
  /** Tooltip text (defaults to mode name + " Mode") */
  tooltipText?: string;
  /** Custom icon for light mode trigger and menu item */
  lightIcon?: ReactNode;
  /** Custom icon for dark mode trigger and menu item */
  darkIcon?: ReactNode;
  /** Custom icon for system mode trigger and menu item */
  systemIcon?: ReactNode;
  /** Paper variant: 'elevation' (shadow) or 'outlined' (border) */
  paperVariant?: 'elevation' | 'outlined';
  /** Additional sx for the root */
  sx?: SxProps<Theme>;
}

// ── Component ──────────────────────────────────────────────────────────────

/**
 * Theme mode switcher dropdown.
 *
 * Fully prop-driven -- no internal settings hook. The parent provides the current
 * mode and handles mode changes via callback.
 */
export function ModeDropdown({
  mode,
  onModeChange,
  lightLabel = 'Light',
  darkLabel = 'Dark',
  systemLabel = 'System',
  tooltipText,
  lightIcon,
  darkIcon,
  systemIcon,
  paperVariant = 'elevation',
  sx,
}: ModeDropdownProps) {
  const [open, setOpen] = useState(false);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);

  const resolvedLightIcon = lightIcon ?? <SunIcon />;
  const resolvedDarkIcon = darkIcon ?? <MoonIcon />;
  const resolvedSystemIcon = systemIcon ?? <LaptopIcon />;

  const getModeIcon = (): ReactNode => {
    if (mode === 'dark') return resolvedDarkIcon;
    if (mode === 'system') return resolvedSystemIcon;

    return resolvedLightIcon;
  };

  const getModeLabel = (): string => {
    if (mode === 'dark') return darkLabel;
    if (mode === 'system') return systemLabel;

    return lightLabel;
  };

  const handleClose = () => {
    setOpen(false);
    setTooltipOpen(false);
  };

  const handleToggle = () => {
    setOpen((prev) => !prev);
  };

  const handleModeSwitch = (newMode: ThemeMode) => {
    handleClose();

    if (mode !== newMode) {
      onModeChange(newMode);
    }
  };

  const resolvedTooltip = tooltipText ?? `${getModeLabel()} Mode`;
  const paperClassName = paperVariant === 'outlined' ? 'border shadow-none' : 'shadow-lg';

  const modeOptions: Array<{ value: ThemeMode; label: string; icon: ReactNode }> = [
    { value: 'light', label: lightLabel, icon: resolvedLightIcon },
    { value: 'dark', label: darkLabel, icon: resolvedDarkIcon },
    { value: 'system', label: systemLabel, icon: resolvedSystemIcon },
  ];

  return (
    <Box {...(sx !== undefined ? { sx } : {})}>
      <Tooltip
        title={resolvedTooltip}
        onOpen={() => setTooltipOpen(true)}
        onClose={() => setTooltipOpen(false)}
        open={open ? false : tooltipOpen}
        slotProps={{ popper: { sx: { textTransform: 'capitalize' } } }}
      >
        <IconButton
          ref={anchorRef}
          onClick={handleToggle}
          className="text-textPrimary"
          aria-label={resolvedTooltip}
          aria-haspopup="menu"
          aria-expanded={open}
        >
          {getModeIcon()}
        </IconButton>
      </Tooltip>
      <Popper
        open={open}
        transition
        disablePortal
        placement="bottom-start"
        anchorEl={anchorRef.current}
        sx={{ minWidth: 160, mt: 1, zIndex: 1 }}
      >
        {({ TransitionProps, placement }) => (
          <Fade
            {...TransitionProps}
            style={{ transformOrigin: placement === 'bottom-start' ? 'left top' : 'right top' }}
          >
            <Paper className={paperClassName}>
              <ClickAwayListener onClickAway={handleClose}>
                <MenuList onKeyDown={handleClose}>
                  {modeOptions.map((option) => (
                    <MenuItem
                      key={option.value}
                      onClick={() => handleModeSwitch(option.value)}
                      selected={mode === option.value}
                      sx={{ gap: 2 }}
                    >
                      <Box component="span" sx={{ display: 'flex', alignItems: 'center' }}>
                        {option.icon}
                      </Box>
                      {option.label}
                    </MenuItem>
                  ))}
                </MenuList>
              </ClickAwayListener>
            </Paper>
          </Fade>
        )}
      </Popper>
    </Box>
  );
}
