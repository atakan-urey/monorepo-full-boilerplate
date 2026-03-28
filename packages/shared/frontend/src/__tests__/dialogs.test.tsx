import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider, createTheme } from '@mui/material/styles';

import { DialogCloseButton } from '../dialogs/DialogCloseButton';
import { ConfirmationDialog } from '../dialogs/ConfirmationDialog';
import { OpenDialogOnElementClick } from '../dialogs/OpenDialogOnElementClick';

// MUI requires a ThemeProvider for styled components
const theme = createTheme();

function MuiWrapper({ children }: { children: React.ReactNode }) {
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}

// ============================================
// DialogCloseButton tests
// ============================================

describe('DialogCloseButton', () => {
  it('should render with default SVG X icon', () => {
    const { container } = render(
      <MuiWrapper>
        <DialogCloseButton />
      </MuiWrapper>,
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();

    // The default icon has two <line> elements forming an X
    const lines = container.querySelectorAll('line');
    expect(lines).toHaveLength(2);
  });

  it('should render with custom icon when provided', () => {
    render(
      <MuiWrapper>
        <DialogCloseButton icon={<span data-testid="custom-icon">X</span>} />
      </MuiWrapper>,
    );

    expect(screen.getByTestId('custom-icon')).toBeInTheDocument();
  });

  it('should fire onClick handler', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    render(
      <MuiWrapper>
        <DialogCloseButton onClick={handleClick} />
      </MuiWrapper>,
    );

    const button = screen.getByRole('button');
    await user.click(button);

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('should have aria-label when provided', () => {
    render(
      <MuiWrapper>
        <DialogCloseButton aria-label="close dialog" />
      </MuiWrapper>,
    );

    expect(screen.getByRole('button', { name: 'close dialog' })).toBeInTheDocument();
  });
});

// ============================================
// ConfirmationDialog tests
// ============================================

describe('ConfirmationDialog', () => {
  const defaultProps = {
    open: true,
    onClose: vi.fn(),
    onConfirm: vi.fn(),
  };

  it('should render nothing when open=false', () => {
    render(
      <MuiWrapper>
        <ConfirmationDialog {...defaultProps} open={false} />
      </MuiWrapper>,
    );

    expect(screen.queryByText('Are you sure?')).not.toBeInTheDocument();
  });

  it('should render default title and message when open=true', () => {
    render(
      <MuiWrapper>
        <ConfirmationDialog {...defaultProps} />
      </MuiWrapper>,
    );

    expect(screen.getByText('Are you sure?')).toBeInTheDocument();
    expect(screen.getByText('This action cannot be undone.')).toBeInTheDocument();
  });

  it('should call onClose when cancel is clicked and no onCancel provided', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <MuiWrapper>
        <ConfirmationDialog open={true} onClose={onClose} onConfirm={vi.fn()} />
      </MuiWrapper>,
    );

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should call onCancel when cancel is clicked and onCancel is provided', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onCancel = vi.fn();

    render(
      <MuiWrapper>
        <ConfirmationDialog open={true} onClose={onClose} onConfirm={vi.fn()} onCancel={onCancel} />
      </MuiWrapper>,
    );

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('should call onConfirm when confirm is clicked', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();

    render(
      <MuiWrapper>
        <ConfirmationDialog open={true} onClose={vi.fn()} onConfirm={onConfirm} />
      </MuiWrapper>,
    );

    await user.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('should show custom title, message, confirm text, and cancel text', () => {
    render(
      <MuiWrapper>
        <ConfirmationDialog
          {...defaultProps}
          title="Delete item?"
          message="This will remove the item permanently."
          confirmText="Delete"
          cancelText="Go back"
        />
      </MuiWrapper>,
    );

    expect(screen.getByText('Delete item?')).toBeInTheDocument();
    expect(screen.getByText('This will remove the item permanently.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Go back' })).toBeInTheDocument();
  });

  it('should render children below message', () => {
    render(
      <MuiWrapper>
        <ConfirmationDialog {...defaultProps}>
          <div data-testid="custom-content">Extra content here</div>
        </ConfirmationDialog>
      </MuiWrapper>,
    );

    expect(screen.getByTestId('custom-content')).toBeInTheDocument();
    expect(screen.getByText('Extra content here')).toBeInTheDocument();
  });

  it('should render icon above title', () => {
    render(
      <MuiWrapper>
        <ConfirmationDialog
          {...defaultProps}
          icon={<span data-testid="warning-icon">Warning</span>}
        />
      </MuiWrapper>,
    );

    const icon = screen.getByTestId('warning-icon');
    expect(icon).toBeInTheDocument();

    // Icon should appear before the title in the DOM
    const title = screen.getByText('Are you sure?');
    // Compare document positions: DOCUMENT_POSITION_FOLLOWING means icon comes first
    // eslint-disable-next-line no-bitwise
    expect(icon.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('should disable buttons during async onConfirm loading', async () => {
    const user = userEvent.setup();

    // Create a promise that we can manually control
    let resolvePromise: () => void;
    const asyncConfirm = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolvePromise = resolve;
        }),
    );

    render(
      <MuiWrapper>
        <ConfirmationDialog open={true} onClose={vi.fn()} onConfirm={asyncConfirm} />
      </MuiWrapper>,
    );

    const confirmButton = screen.getByRole('button', { name: 'Confirm' });
    const cancelButton = screen.getByRole('button', { name: 'Cancel' });

    // Buttons should be enabled initially
    expect(confirmButton).not.toBeDisabled();
    expect(cancelButton).not.toBeDisabled();

    // Click confirm to start async operation
    await user.click(confirmButton);

    // Buttons should now be disabled
    await waitFor(() => {
      expect(confirmButton).toBeDisabled();
      expect(cancelButton).toBeDisabled();
    });

    // CircularProgress should be visible (rendered as role="progressbar")
    expect(screen.getByRole('progressbar')).toBeInTheDocument();

    // Resolve the promise to end loading
    await act(async () => {
      resolvePromise!();
    });

    // Buttons should be enabled again
    await waitFor(() => {
      expect(confirmButton).not.toBeDisabled();
      expect(cancelButton).not.toBeDisabled();
    });
  });

  it('should show close button by default', () => {
    render(
      <MuiWrapper>
        <ConfirmationDialog {...defaultProps} />
      </MuiWrapper>,
    );

    // The close button has aria-label="close" set in the component
    expect(screen.getByRole('button', { name: 'close' })).toBeInTheDocument();
  });

  it('should hide close button when showCloseButton=false', () => {
    render(
      <MuiWrapper>
        <ConfirmationDialog {...defaultProps} showCloseButton={false} />
      </MuiWrapper>,
    );

    expect(screen.queryByRole('button', { name: 'close' })).not.toBeInTheDocument();
  });

  it('should hide close button when loading', async () => {
    const user = userEvent.setup();

    let resolvePromise: () => void;
    const asyncConfirm = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolvePromise = resolve;
        }),
    );

    render(
      <MuiWrapper>
        <ConfirmationDialog open={true} onClose={vi.fn()} onConfirm={asyncConfirm} />
      </MuiWrapper>,
    );

    // Close button is visible before loading
    expect(screen.getByRole('button', { name: 'close' })).toBeInTheDocument();

    // Start async confirm
    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    // Close button should be hidden during loading
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'close' })).not.toBeInTheDocument();
    });

    // Cleanup: resolve the promise
    await act(async () => {
      resolvePromise!();
    });
  });

  it('should use external isLoading prop when provided', () => {
    render(
      <MuiWrapper>
        <ConfirmationDialog {...defaultProps} isLoading={true} />
      </MuiWrapper>,
    );

    expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    // Close button should be hidden when loading
    expect(screen.queryByRole('button', { name: 'close' })).not.toBeInTheDocument();
  });
});

// ============================================
// OpenDialogOnElementClick tests
// ============================================

describe('OpenDialogOnElementClick', () => {
  // Simple trigger component
  function TriggerButton({ onClick, ...props }: { onClick: (e: React.MouseEvent) => void; label?: string }) {
    return (
      <button onClick={onClick} {...props}>
        {props.label ?? 'Open'}
      </button>
    );
  }

  // Simple dialog component
  function TestDialog({ open, setOpen, title }: { open: boolean; setOpen: (open: boolean) => void; title?: string }) {
    if (!open) return null;
    return (
      <div data-testid="test-dialog" role="dialog">
        <p>{title ?? 'Dialog Content'}</p>
        <button onClick={() => setOpen(false)}>Close Dialog</button>
      </div>
    );
  }

  it('should render the trigger element', () => {
    render(
      <OpenDialogOnElementClick
        element={TriggerButton}
        dialog={TestDialog}
        elementProps={{ label: 'Click me' }}
      />,
    );

    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('should open dialog when trigger is clicked', async () => {
    const user = userEvent.setup();

    render(
      <OpenDialogOnElementClick element={TriggerButton} dialog={TestDialog} />
    );

    // Dialog should not be visible initially
    expect(screen.queryByTestId('test-dialog')).not.toBeInTheDocument();

    // Click the trigger
    await user.click(screen.getByText('Open'));

    // Dialog should now be visible
    expect(screen.getByTestId('test-dialog')).toBeInTheDocument();
  });

  it('should pass open=true to dialog after trigger click', async () => {
    const user = userEvent.setup();

    render(
      <OpenDialogOnElementClick
        element={TriggerButton}
        dialog={TestDialog}
        dialogProps={{ title: 'Test Title' }}
      />,
    );

    await user.click(screen.getByText('Open'));

    // Dialog renders with the title, confirming open=true was passed
    expect(screen.getByText('Test Title')).toBeInTheDocument();
  });

  it('should allow dialog to close itself via setOpen(false)', async () => {
    const user = userEvent.setup();

    render(
      <OpenDialogOnElementClick element={TriggerButton} dialog={TestDialog} />,
    );

    // Open the dialog
    await user.click(screen.getByText('Open'));
    expect(screen.getByTestId('test-dialog')).toBeInTheDocument();

    // Close via the dialog's internal button that calls setOpen(false)
    await user.click(screen.getByText('Close Dialog'));
    expect(screen.queryByTestId('test-dialog')).not.toBeInTheDocument();
  });

  it('should forward elementProps to the trigger element', () => {
    render(
      <OpenDialogOnElementClick
        element={TriggerButton}
        dialog={TestDialog}
        elementProps={{ label: 'Custom Label' }}
      />,
    );

    expect(screen.getByText('Custom Label')).toBeInTheDocument();
  });

  it('should forward dialogProps to the dialog component', async () => {
    const user = userEvent.setup();

    render(
      <OpenDialogOnElementClick
        element={TriggerButton}
        dialog={TestDialog}
        dialogProps={{ title: 'Forwarded Title' }}
      />,
    );

    await user.click(screen.getByText('Open'));

    expect(screen.getByText('Forwarded Title')).toBeInTheDocument();
  });
});
