'use client';

import { useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import Typography from '@mui/material/Typography';

import { DialogCloseButton } from './DialogCloseButton';

export interface ConfirmationDialogProps {
  /** Whether the dialog is open */
  open: boolean;
  /** Called when the dialog should close (backdrop click, escape, close button, or cancel) */
  onClose: () => void;
  /** Called when the user clicks the confirm button. Supports async handlers for loading state. */
  onConfirm: () => void | Promise<void>;
  /** Called when the user clicks the cancel button. Falls back to onClose if not provided. */
  onCancel?: () => void;
  /** Dialog title */
  title?: string;
  /** Dialog message/description */
  message?: string;
  /** Custom content rendered below the message. Use for complex confirmation UIs. */
  children?: ReactNode;
  /** Confirm button text */
  confirmText?: string;
  /** Cancel button text */
  cancelText?: string;
  /** Color of the confirm button */
  confirmColor?: 'primary' | 'error' | 'warning' | 'success';
  /** Icon element rendered above the title */
  icon?: ReactNode;
  /** External loading state. When true, disables buttons and shows a spinner on confirm. */
  isLoading?: boolean;
  /** Maximum width of the dialog */
  maxWidth?: 'xs' | 'sm' | 'md';
  /** Show the close button (X) in the top-right corner */
  showCloseButton?: boolean;
  /** Custom sx for the Dialog component */
  sx?: SxProps<Theme>;
}

/**
 * Generic, prop-driven confirmation dialog.
 *
 * Supports both synchronous and asynchronous confirm handlers.
 * When `onConfirm` returns a Promise, the dialog automatically enters a loading
 * state (unless `isLoading` is explicitly controlled externally).
 *
 * @example
 * ```tsx
 * // Simple confirmation
 * <ConfirmationDialog
 *   open={open}
 *   onClose={() => setOpen(false)}
 *   onConfirm={handleDelete}
 *   title="Delete item?"
 *   message="This action cannot be undone."
 *   confirmColor="error"
 *   confirmText="Delete"
 * />
 *
 * // With async handler (auto-loading)
 * <ConfirmationDialog
 *   open={open}
 *   onClose={() => setOpen(false)}
 *   onConfirm={async () => {
 *     await deleteItem(id);
 *     setOpen(false);
 *   }}
 *   title="Are you sure?"
 * />
 *
 * // With custom icon
 * <ConfirmationDialog
 *   open={open}
 *   onClose={() => setOpen(false)}
 *   onConfirm={handleConfirm}
 *   icon={<WarningIcon sx={{ fontSize: 64, color: 'warning.main' }} />}
 * />
 * ```
 */
export function ConfirmationDialog({
  open,
  onClose,
  onConfirm,
  onCancel,
  title = 'Are you sure?',
  message = 'This action cannot be undone.',
  children,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  confirmColor = 'primary',
  icon,
  isLoading: externalLoading,
  maxWidth = 'xs',
  showCloseButton = true,
  sx,
}: ConfirmationDialogProps) {
  const [internalLoading, setInternalLoading] = useState(false);

  // Use external loading if provided, otherwise fall back to internal auto-loading
  const loading = externalLoading !== undefined ? externalLoading : internalLoading;

  const handleConfirm = useCallback(async () => {
    const result = onConfirm();

    // If onConfirm returns a Promise and no external loading is provided, manage loading internally
    if (result instanceof Promise && externalLoading === undefined) {
      setInternalLoading(true);

      try {
        await result;
      } finally {
        setInternalLoading(false);
      }
    }
  }, [onConfirm, externalLoading]);

  const handleCancel = useCallback(() => {
    if (onCancel) {
      onCancel();
    } else {
      onClose();
    }
  }, [onCancel, onClose]);

  return (
    <Dialog
      fullWidth
      open={open}
      onClose={loading ? undefined : onClose}
      maxWidth={maxWidth}
      {...(sx !== undefined ? { sx } : {})}
    >
      {showCloseButton && !loading && <DialogCloseButton onClick={onClose} aria-label="close" />}

      <DialogContent
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          pt: { xs: 6, sm: 8 },
          pb: { xs: 2, sm: 3 },
          px: { xs: 4, sm: 8 },
        }}
      >
        {icon && <Box sx={{ mb: 3 }}>{icon}</Box>}

        <Typography variant="h5" sx={{ mb: 1 }}>
          {title}
        </Typography>

        {message && (
          <Typography sx={{ mb: children ? 2 : 0, color: 'var(--mui-palette-text-secondary)' }}>
            {message}
          </Typography>
        )}

        {children}
      </DialogContent>

      <DialogActions
        sx={{
          justifyContent: 'center',
          pb: { xs: 4, sm: 8 },
          px: { xs: 4, sm: 8 },
          pt: 0,
          gap: 2,
        }}
      >
        <Button
          variant="contained"
          color={confirmColor}
          onClick={handleConfirm}
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} color="inherit" /> : undefined}
        >
          {confirmText}
        </Button>
        <Button variant="outlined" color="secondary" onClick={handleCancel} disabled={loading}>
          {cancelText}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
