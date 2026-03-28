'use client';

import { useRef, useState } from 'react';

import type { ReactNode } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';

import Box from '@mui/material/Box';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import Fade from '@mui/material/Fade';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import Paper from '@mui/material/Paper';
import Popper from '@mui/material/Popper';
import Tooltip from '@mui/material/Tooltip';

// ── Default icon SVG ───────────────────────────────────────────────────────

function GlobeIcon() {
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
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}

// ── Types ──────────────────────────────────────────────────────────────────

export interface LanguageOption {
  /** Language code (e.g. 'en', 'tr', 'fr') */
  code: string;
  /** Display label (e.g. 'English', 'Turkish') */
  label: string;
  /** Optional icon element (flag emoji, SVG, etc.) */
  icon?: ReactNode;
}

export interface LanguageDropdownProps {
  /** Available languages */
  languages: LanguageOption[];
  /** Currently selected language code */
  currentLanguage: string;
  /** Callback when a language is selected */
  onLanguageChange: (code: string) => void;
  /** Trigger icon element (defaults to globe SVG) */
  triggerIcon?: ReactNode;
  /** Paper variant: 'elevation' (shadow) or 'outlined' (border) */
  paperVariant?: 'elevation' | 'outlined';
  /** Tooltip text for the trigger button */
  tooltipText?: string;
  /** Additional sx for the root */
  sx?: SxProps<Theme>;
}

// ── Component ──────────────────────────────────────────────────────────────

/**
 * Language switcher dropdown.
 *
 * Fully prop-driven -- no router dependencies. The parent provides the list of
 * languages, the current language, and handles changes via callback.
 */
export function LanguageDropdown({
  languages,
  currentLanguage,
  onLanguageChange,
  triggerIcon,
  paperVariant = 'elevation',
  tooltipText,
  sx,
}: LanguageDropdownProps) {
  const [open, setOpen] = useState(false);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);

  const handleClose = () => {
    setOpen(false);
    setTooltipOpen(false);
  };

  const handleToggle = () => {
    setOpen((prev) => !prev);
  };

  const handleLanguageSelect = (code: string) => {
    handleClose();

    if (code !== currentLanguage) {
      onLanguageChange(code);
    }
  };

  const paperClassName = paperVariant === 'outlined' ? 'border shadow-none' : 'shadow-lg';

  const triggerButton = (
    <IconButton
      ref={anchorRef}
      onClick={handleToggle}
      className="text-textPrimary"
      aria-label={tooltipText ?? 'Change language'}
      aria-haspopup="menu"
      aria-expanded={open}
    >
      {triggerIcon ?? <GlobeIcon />}
    </IconButton>
  );

  return (
    <Box {...(sx !== undefined ? { sx } : {})}>
      {tooltipText ? (
        <Tooltip
          title={tooltipText}
          onOpen={() => setTooltipOpen(true)}
          onClose={() => setTooltipOpen(false)}
          open={open ? false : tooltipOpen}
        >
          {triggerButton}
        </Tooltip>
      ) : (
        triggerButton
      )}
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
                  {languages.map((lang) => (
                    <MenuItem
                      key={lang.code}
                      onClick={() => handleLanguageSelect(lang.code)}
                      selected={currentLanguage === lang.code}
                      sx={{ gap: 2 }}
                    >
                      {lang.icon && (
                        <Box component="span" sx={{ display: 'flex', alignItems: 'center' }}>
                          {lang.icon}
                        </Box>
                      )}
                      {lang.label}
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
