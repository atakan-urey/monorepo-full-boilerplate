'use client';

import { useRef, useState, useEffect, useCallback } from 'react';

import type { ElementType, ReactNode } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';

import Box from '@mui/material/Box';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import Divider from '@mui/material/Divider';
import Fade from '@mui/material/Fade';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Popper from '@mui/material/Popper';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

// ── Default icon SVGs ──────────────────────────────────────────────────────

function GridIcon() {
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
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

// ── Types ──────────────────────────────────────────────────────────────────

export interface ShortcutItem {
  /** Unique key for the shortcut */
  key: string;
  /** Shortcut title */
  title: string;
  /** Shortcut subtitle / description */
  subtitle: string;
  /** Shortcut icon element */
  icon: ReactNode;
  /** Navigation href (uses LinkComponent) */
  href?: string;
  /** Click handler */
  onClick?: () => void;
}

export interface ShortcutsDropdownProps {
  /** List of shortcut items */
  shortcuts: ShortcutItem[];
  /** Dropdown title */
  title?: string;
  /** Tooltip text for the "add" button */
  addTooltip?: string;
  /** Callback when the "add" button is clicked */
  onAdd?: () => void;
  /** Custom trigger icon element (defaults to grid SVG) */
  triggerIcon?: ReactNode;
  /** Custom "add" button icon (defaults to plus SVG) */
  addIcon?: ReactNode;
  /** Component for rendering navigation links (e.g. Next.js Link) */
  LinkComponent?: ElementType;
  /** Paper variant: 'elevation' (shadow) or 'outlined' (border) */
  paperVariant?: 'elevation' | 'outlined';
  /** Max height of the shortcuts scroll area (in px) */
  maxHeight?: number;
  /** Additional sx for the root */
  sx?: SxProps<Theme>;
}

// ── Component ──────────────────────────────────────────────────────────────

/**
 * Shortcuts / quick-access dropdown (grid layout).
 *
 * Fully prop-driven -- no router dependencies. The parent provides shortcut
 * items with icons and optional navigation hrefs. Uses native scrolling.
 */
export function ShortcutsDropdown({
  shortcuts,
  title = 'Shortcuts',
  addTooltip = 'Add Shortcut',
  onAdd,
  triggerIcon,
  addIcon,
  LinkComponent = 'a',
  paperVariant = 'elevation',
  maxHeight = 400,
  sx,
}: ShortcutsDropdownProps) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);
  const popperRef = useRef<HTMLDivElement | null>(null);

  const handleClose = useCallback(() => {
    setOpen(false);
  }, []);

  const handleToggle = useCallback(() => {
    setOpen((prev) => !prev);
  }, []);

  const handleShortcutClick = (item: ShortcutItem) => {
    handleClose();

    if (item.onClick) {
      item.onClick();
    }
  };

  // Adjust popper height on resize
  useEffect(() => {
    const adjustPopoverHeight = () => {
      if (popperRef.current) {
        const availableHeight = window.innerHeight - 100;

        popperRef.current.style.height = `${Math.min(availableHeight, 550)}px`;
      }
    };

    window.addEventListener('resize', adjustPopoverHeight);

    return () => {
      window.removeEventListener('resize', adjustPopoverHeight);
    };
  }, []);

  const paperClassName = paperVariant === 'outlined' ? 'border shadow-none' : 'shadow-lg';

  return (
    <Box {...(sx !== undefined ? { sx } : {})}>
      <IconButton
        ref={anchorRef}
        onClick={handleToggle}
        className="text-textPrimary"
        aria-label={title}
        aria-haspopup="true"
        aria-expanded={open}
      >
        {triggerIcon ?? <GridIcon />}
      </IconButton>
      <Popper
        open={open}
        transition
        disablePortal
        placement="bottom-end"
        ref={popperRef}
        anchorEl={anchorRef.current}
        sx={{ width: { xs: '100%', sm: 384 }, mt: 1, zIndex: 1, maxHeight: 550 }}
      >
        {({ TransitionProps, placement }) => (
          <Fade
            {...TransitionProps}
            style={{ transformOrigin: placement === 'bottom-end' ? 'right top' : 'left top' }}
          >
            <Paper
              className={paperClassName}
              sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}
            >
              <ClickAwayListener onClickAway={handleClose}>
                <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                  {/* Header */}
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      py: 2,
                      px: 3,
                      width: '100%',
                      gap: 1,
                    }}
                  >
                    <Typography variant="h6" sx={{ flex: '1 1 auto' }}>
                      {title}
                    </Typography>
                    {onAdd && (
                      <Tooltip
                        title={addTooltip}
                        placement={placement === 'bottom-end' ? 'left' : 'right'}
                      >
                        <IconButton size="small" onClick={onAdd} className="text-textPrimary">
                          {addIcon ?? <PlusIcon />}
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>

                  <Divider />

                  {/* Shortcuts grid with native scrolling */}
                  <Box
                    sx={{
                      flex: '1 1 auto',
                      overflowY: 'auto',
                      overflowX: 'hidden',
                      maxHeight,
                    }}
                  >
                    {shortcuts.length === 0 ? (
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'center',
                          alignItems: 'center',
                          py: 6,
                        }}
                      >
                        <Typography
                          variant="body2"
                          sx={{ color: 'var(--mui-palette-text-secondary)' }}
                        >
                          No shortcuts
                        </Typography>
                      </Box>
                    ) : (
                      <Grid container>
                        {shortcuts.map((shortcut, index) => {
                          const isLastRow =
                            index >= shortcuts.length - (shortcuts.length % 2 === 0 ? 2 : 1);
                          const isOdd = index % 2 === 0;

                          const shortcutContent = (
                            <Box
                              sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                p: 4,
                                gap: 2,
                                height: '100%',
                                '&:hover': { bgcolor: 'var(--mui-palette-action-hover)' },
                                textDecoration: 'none',
                                color: 'inherit',
                              }}
                            >
                              <Box
                                sx={{
                                  width: 50,
                                  height: 50,
                                  borderRadius: '50%',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  bgcolor: 'var(--mui-palette-action-selected)',
                                  color: 'var(--mui-palette-text-primary)',
                                }}
                              >
                                {shortcut.icon}
                              </Box>
                              <Box
                                sx={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'center',
                                  textAlign: 'center',
                                }}
                              >
                                <Typography
                                  sx={{ fontWeight: 500, color: 'var(--mui-palette-text-primary)' }}
                                >
                                  {shortcut.title}
                                </Typography>
                                <Typography
                                  variant="body2"
                                  sx={{ color: 'var(--mui-palette-text-secondary)' }}
                                >
                                  {shortcut.subtitle}
                                </Typography>
                              </Box>
                            </Box>
                          );

                          return (
                            <Grid
                              key={shortcut.key}
                              size={{ xs: 6 }}
                              sx={{
                                ...(!isLastRow
                                  ? { borderBottom: 1, borderColor: 'var(--mui-palette-divider)' }
                                  : {}),
                                ...(isOdd
                                  ? { borderRight: 1, borderColor: 'var(--mui-palette-divider)' }
                                  : {}),
                                cursor: 'pointer',
                              }}
                              onClick={() => handleShortcutClick(shortcut)}
                            >
                              {shortcut.href ? (
                                <Box
                                  component={LinkComponent}
                                  href={shortcut.href}
                                  sx={{
                                    textDecoration: 'none',
                                    color: 'inherit',
                                    display: 'block',
                                    height: '100%',
                                  }}
                                >
                                  {shortcutContent}
                                </Box>
                              ) : (
                                shortcutContent
                              )}
                            </Grid>
                          );
                        })}
                      </Grid>
                    )}
                  </Box>
                </Box>
              </ClickAwayListener>
            </Paper>
          </Fade>
        )}
      </Popper>
    </Box>
  );
}
