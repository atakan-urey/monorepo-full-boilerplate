'use client';

import { useRef, useState } from 'react';

import type { ElementType, ReactNode } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';

import Avatar from '@mui/material/Avatar';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import Divider from '@mui/material/Divider';
import Fade from '@mui/material/Fade';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import Paper from '@mui/material/Paper';
import Popper from '@mui/material/Popper';
import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

// ── Default icon SVGs ──────────────────────────────────────────────────────

function LogoutIcon() {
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
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

// ── Types ──────────────────────────────────────────────────────────────────

export interface UserMenuItem {
  /** Unique key for the menu item */
  key: string;
  /** Display label */
  label: string;
  /** Icon element (placed before label) */
  icon?: ReactNode;
  /** Click handler */
  onClick?: () => void;
  /** Navigation href (uses LinkComponent) */
  href?: string;
}

export interface UserDropdownProps {
  /** User display name */
  userName: string;
  /** User email shown below the name */
  userEmail?: string;
  /** User avatar image URL */
  userAvatar?: string;
  /** Custom menu items between the user info and logout button */
  menuItems?: UserMenuItem[];
  /** Logout callback -- called when the logout button is clicked */
  onLogout: () => void;
  /** Logout button text */
  logoutText?: string;
  /** Logout button icon */
  logoutIcon?: ReactNode;
  /** Component for rendering navigation links (e.g. Next.js Link) */
  LinkComponent?: ElementType;
  /** Paper variant: 'elevation' (shadow) or 'outlined' (border) */
  paperVariant?: 'elevation' | 'outlined';
  /** Status badge color (CSS color value). Set to empty string to hide the badge. */
  statusColor?: string;
  /** Additional sx for the root */
  sx?: SxProps<Theme>;
}

// ── Styled Components ──────────────────────────────────────────────────────

const BadgeContentSpan = styled('span')<{ statusColor: string }>(({ statusColor }) => ({
  width: 8,
  height: 8,
  borderRadius: '50%',
  cursor: 'pointer',
  backgroundColor: statusColor,
  boxShadow: '0 0 0 2px var(--mui-palette-background-paper)',
}));

// ── Component ──────────────────────────────────────────────────────────────

/**
 * User profile dropdown menu.
 *
 * Fully prop-driven -- no NextAuth, no Next.js router. The parent provides user
 * data, menu items, and handles logout via callback.
 */
export function UserDropdown({
  userName,
  userEmail,
  userAvatar,
  menuItems = [],
  onLogout,
  logoutText = 'Logout',
  logoutIcon,
  LinkComponent = 'a',
  paperVariant = 'elevation',
  statusColor = 'var(--mui-palette-success-main)',
  sx,
}: UserDropdownProps) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);

  const handleToggle = () => {
    setOpen((prev) => !prev);
  };

  const handleClose = (event?: Event | React.SyntheticEvent) => {
    if (event && anchorRef.current && anchorRef.current.contains(event.target as HTMLElement)) {
      return;
    }

    setOpen(false);
  };

  const handleMenuItemClick = (item: UserMenuItem) => {
    setOpen(false);

    if (item.onClick) {
      item.onClick();
    }
  };

  const handleLogout = () => {
    setOpen(false);
    onLogout();
  };

  const paperClassName = paperVariant === 'outlined' ? 'border shadow-none' : 'shadow-lg';

  const avatarElement = (
    <Avatar
      alt={userName}
      {...(userAvatar !== undefined ? { src: userAvatar } : {})}
      onClick={handleToggle}
      role="button"
      aria-label={`User menu for ${userName}`}
      aria-haspopup="menu"
      aria-expanded={open}
      tabIndex={0}
      sx={{ cursor: 'pointer', width: 38, height: 38 }}
    />
  );

  return (
    <Box {...(sx !== undefined ? { sx } : {})}>
      {statusColor ? (
        <Badge
          ref={anchorRef}
          overlap="circular"
          badgeContent={<BadgeContentSpan statusColor={statusColor} onClick={handleToggle} />}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          sx={{ ml: 1 }}
        >
          {avatarElement}
        </Badge>
      ) : (
        <Box ref={anchorRef} sx={{ ml: 1, display: 'inline-flex' }}>
          {avatarElement}
        </Box>
      )}
      <Popper
        open={open}
        transition
        disablePortal
        placement="bottom-end"
        anchorEl={anchorRef.current}
        sx={{ minWidth: 240, mt: 1, zIndex: 1 }}
      >
        {({ TransitionProps, placement }) => (
          <Fade
            {...TransitionProps}
            style={{
              transformOrigin: placement === 'bottom-end' ? 'right top' : 'left top',
            }}
          >
            <Paper className={paperClassName}>
              <ClickAwayListener onClickAway={(e) => handleClose(e)}>
                <MenuList>
                  {/* User info header */}
                  <Box
                    sx={{ display: 'flex', alignItems: 'center', py: 1, px: 4, gap: 2 }}
                    tabIndex={-1}
                  >
                    <Avatar
                      alt={userName}
                      {...(userAvatar !== undefined ? { src: userAvatar } : {})}
                    />
                    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                      <Typography
                        sx={{ fontWeight: 500, color: 'var(--mui-palette-text-primary)' }}
                      >
                        {userName}
                      </Typography>
                      {userEmail && (
                        <Typography
                          variant="caption"
                          sx={{ color: 'var(--mui-palette-text-secondary)' }}
                        >
                          {userEmail}
                        </Typography>
                      )}
                    </Box>
                  </Box>

                  <Divider sx={{ my: 0.5 }} />

                  {/* Custom menu items */}
                  {menuItems.map((item) => {
                    const menuItemContent = (
                      <>
                        {item.icon && (
                          <Box
                            component="span"
                            sx={{ display: 'flex', alignItems: 'center', mr: 1.5 }}
                          >
                            {item.icon}
                          </Box>
                        )}
                        <Typography sx={{ color: 'var(--mui-palette-text-primary)' }}>
                          {item.label}
                        </Typography>
                      </>
                    );

                    if (item.href) {
                      return (
                        <MenuItem
                          key={item.key}
                          sx={{ mx: 1, gap: 1, p: 0 }}
                          onClick={() => handleMenuItemClick(item)}
                        >
                          <Box
                            component={LinkComponent}
                            href={item.href}
                            sx={{
                              textDecoration: 'none',
                              color: 'inherit',
                              display: 'flex',
                              alignItems: 'center',
                              width: '100%',
                              px: 2,
                              py: 1,
                            }}
                          >
                            {menuItemContent}
                          </Box>
                        </MenuItem>
                      );
                    }

                    return (
                      <MenuItem
                        key={item.key}
                        sx={{ mx: 1, gap: 1 }}
                        onClick={() => handleMenuItemClick(item)}
                      >
                        {menuItemContent}
                      </MenuItem>
                    );
                  })}

                  {/* Logout button */}
                  <Box sx={{ display: 'flex', alignItems: 'center', py: 1, px: 2 }}>
                    <Button
                      fullWidth
                      variant="contained"
                      color="error"
                      size="small"
                      endIcon={logoutIcon ?? <LogoutIcon />}
                      onClick={handleLogout}
                      sx={{ '& .MuiButton-endIcon': { marginInlineStart: 1.5 } }}
                    >
                      {logoutText}
                    </Button>
                  </Box>
                </MenuList>
              </ClickAwayListener>
            </Paper>
          </Fade>
        )}
      </Popper>
    </Box>
  );
}
