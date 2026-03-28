'use client';

import { useRef, useState, useEffect } from 'react';

import type { MouseEvent, ReactNode } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';

import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import Divider from '@mui/material/Divider';
import Fade from '@mui/material/Fade';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Popper from '@mui/material/Popper';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

// ── Default icon SVGs ──────────────────────────────────────────────────────

function BellIcon() {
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
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

function MailIcon() {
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
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M22 7l-10 7L2 7" />
    </svg>
  );
}

function MailOpenIcon() {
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
      <path d="M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h8" />
      <path d="M22 7l-10 7L2 7" />
      <path d="M16 19h6" />
      <path d="M19 16v6" />
    </svg>
  );
}

function CloseIcon() {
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
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

// ── Types ──────────────────────────────────────────────────────────────────

export interface NotificationItem {
  /** Unique identifier */
  id: string;
  /** Notification title */
  title: string;
  /** Notification subtitle / description */
  subtitle: string;
  /** Time string (e.g. "2 hours ago") */
  time: string;
  /** Whether the notification has been read */
  read: boolean;
  /** Avatar element (image, icon, or initials -- any ReactNode) */
  avatar?: ReactNode;
}

export interface NotificationsDropdownProps {
  /** List of notification items */
  notifications: NotificationItem[];
  /** Callback when a notification read state is toggled */
  onNotificationRead?: (id: string, read: boolean) => void;
  /** Callback when a notification is removed */
  onNotificationRemove?: (id: string) => void;
  /** Callback when "Read all" is clicked */
  onReadAll?: () => void;
  /** Callback when "View all" is clicked */
  onViewAll?: () => void;
  /** Dropdown title */
  title?: string;
  /** "View All" button text */
  viewAllText?: string;
  /** Custom bell icon for the trigger */
  bellIcon?: ReactNode;
  /** Paper variant: 'elevation' (shadow) or 'outlined' (border) */
  paperVariant?: 'elevation' | 'outlined';
  /** Max height of the notifications scroll area (in px) */
  maxHeight?: number;
  /** Additional sx for the root */
  sx?: SxProps<Theme>;
}

// ── Component ──────────────────────────────────────────────────────────────

/**
 * Notifications dropdown with bell icon badge.
 *
 * All data and actions are prop-driven. Uses native `overflow-y: auto` for
 * scrolling (no PerfectScrollbar dependency). Avatars are plain ReactNode.
 */
export function NotificationsDropdown({
  notifications,
  onNotificationRead,
  onNotificationRemove,
  onReadAll,
  onViewAll,
  title = 'Notifications',
  viewAllText = 'View All Notifications',
  bellIcon,
  paperVariant = 'elevation',
  maxHeight = 400,
  sx,
}: NotificationsDropdownProps) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);
  const popperRef = useRef<HTMLDivElement | null>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const allRead = notifications.every((n) => n.read);

  const handleClose = () => {
    setOpen(false);
  };

  const handleToggle = () => {
    setOpen((prev) => !prev);
  };

  const handleReadNotification = (event: MouseEvent<HTMLElement>, id: string, read: boolean) => {
    event.stopPropagation();

    if (onNotificationRead) {
      onNotificationRead(id, read);
    }
  };

  const handleRemoveNotification = (event: MouseEvent<HTMLElement>, id: string) => {
    event.stopPropagation();

    if (onNotificationRemove) {
      onNotificationRemove(id);
    }
  };

  const handleReadAll = () => {
    if (onReadAll) {
      onReadAll();
    }
  };

  const handleViewAll = () => {
    handleClose();

    if (onViewAll) {
      onViewAll();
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
        aria-label={`${title}${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <Badge
          color="error"
          variant="dot"
          overlap="circular"
          invisible={unreadCount === 0}
          sx={{
            cursor: 'pointer',
            '& .MuiBadge-dot': {
              top: 6,
              right: 5,
              boxShadow: 'var(--mui-palette-background-paper) 0px 0px 0px 2px',
            },
          }}
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
          {bellIcon ?? <BellIcon />}
        </Badge>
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
                    {unreadCount > 0 && (
                      <Chip
                        size="small"
                        variant="outlined"
                        color="primary"
                        label={`${unreadCount} New`}
                      />
                    )}
                    <Tooltip
                      title={allRead ? 'Mark all as unread' : 'Mark all as read'}
                      placement={placement === 'bottom-end' ? 'left' : 'right'}
                    >
                      {notifications.length > 0 ? (
                        <IconButton
                          size="small"
                          onClick={handleReadAll}
                          className="text-textPrimary"
                        >
                          {allRead ? <MailIcon /> : <MailOpenIcon />}
                        </IconButton>
                      ) : (
                        <span />
                      )}
                    </Tooltip>
                  </Box>

                  <Divider />

                  {/* Notification list with native scrolling */}
                  <Box
                    sx={{
                      flex: '1 1 auto',
                      overflowY: 'auto',
                      overflowX: 'hidden',
                      maxHeight,
                    }}
                  >
                    {notifications.length === 0 ? (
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
                          No notifications
                        </Typography>
                      </Box>
                    ) : (
                      notifications.map((notification, index) => (
                        <Box
                          key={notification.id}
                          sx={{
                            display: 'flex',
                            py: 2,
                            px: 3,
                            gap: 2,
                            cursor: 'pointer',
                            '&:hover': { bgcolor: 'var(--mui-palette-action-hover)' },
                            '&:hover .notification-actions': { visibility: 'visible' },
                            ...(index !== notifications.length - 1
                              ? { borderBottom: 1, borderColor: 'var(--mui-palette-divider)' }
                              : {}),
                          }}
                          onClick={(e) => handleReadNotification(e, notification.id, true)}
                        >
                          {/* Avatar */}
                          {notification.avatar && (
                            <Box
                              sx={{
                                flexShrink: 0,
                                display: 'flex',
                                alignItems: 'flex-start',
                                pt: 0.5,
                              }}
                            >
                              {notification.avatar}
                            </Box>
                          )}

                          {/* Content */}
                          <Box sx={{ flex: '1 1 auto', minWidth: 0 }}>
                            <Typography
                              variant="body2"
                              sx={{
                                fontWeight: 500,
                                mb: 0.5,
                                color: 'var(--mui-palette-text-primary)',
                              }}
                            >
                              {notification.title}
                            </Typography>
                            <Typography
                              variant="caption"
                              sx={{
                                mb: 1,
                                display: 'block',
                                color: 'var(--mui-palette-text-secondary)',
                              }}
                            >
                              {notification.subtitle}
                            </Typography>
                            <Typography
                              variant="caption"
                              sx={{ color: 'var(--mui-palette-text-disabled)' }}
                            >
                              {notification.time}
                            </Typography>
                          </Box>

                          {/* Actions */}
                          <Box
                            className="notification-actions"
                            sx={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'flex-end',
                              gap: 1,
                              flexShrink: 0,
                            }}
                          >
                            <Badge
                              variant="dot"
                              color={notification.read ? 'secondary' : 'primary'}
                              onClick={(e) =>
                                handleReadNotification(e, notification.id, !notification.read)
                              }
                              sx={{
                                mt: 0.5,
                                mr: 0.5,
                                cursor: 'pointer',
                                ...(notification.read
                                  ? {
                                      visibility: 'hidden',
                                      '.notification-actions &': { visibility: 'visible' },
                                    }
                                  : {}),
                              }}
                            />
                            {onNotificationRemove && (
                              <Box
                                component="span"
                                role="button"
                                aria-label={`Remove notification: ${notification.title}`}
                                tabIndex={0}
                                sx={{
                                  visibility: 'hidden',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  color: 'var(--mui-palette-text-secondary)',
                                  '&:hover': { color: 'var(--mui-palette-text-primary)' },
                                }}
                                onClick={(e: MouseEvent<HTMLSpanElement>) =>
                                  handleRemoveNotification(e, notification.id)
                                }
                              >
                                <CloseIcon />
                              </Box>
                            )}
                          </Box>
                        </Box>
                      ))
                    )}
                  </Box>

                  <Divider />

                  {/* Footer */}
                  <Box sx={{ p: 2 }}>
                    <Button fullWidth variant="contained" size="small" onClick={handleViewAll}>
                      {viewAllText}
                    </Button>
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
