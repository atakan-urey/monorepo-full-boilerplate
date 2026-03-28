import { toast as sonnerToast, ExternalToast } from 'sonner';

// ============================================
// Toast Types
// ============================================

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'loading';

export interface ToastOptions extends ExternalToast {
  /** Toast type */
  type?: ToastType;
}

// ============================================
// Toast API
// ============================================

/**
 * Typed toast API wrapping Sonner
 *
 * @example
 * ```tsx
 * import { toast } from '@boilerplate/shared-frontend/notifications';
 *
 * // Simple usage
 * toast.success('User created successfully');
 * toast.error('Failed to save changes');
 *
 * // With options
 * toast.success('Saved!', {
 *   description: 'Your changes have been saved.',
 *   duration: 3000,
 * });
 *
 * // Loading toast
 * const loadingId = toast.loading('Saving...');
 * // Later, update it:
 * toast.dismiss(loadingId);
 * toast.success('Saved!');
 *
 * // Promise toast
 * toast.promise(saveUser(), {
 *   loading: 'Saving user...',
 *   success: 'User saved!',
 *   error: 'Failed to save user',
 * });
 * ```
 */
export const toast = {
  /**
   * Show a basic toast message
   */
  message: (message: string, options?: ToastOptions): string | number => {
    return sonnerToast(message, options);
  },

  /**
   * Show a success toast
   */
  success: (message: string, options?: ToastOptions): string | number => {
    return sonnerToast.success(message, options);
  },

  /**
   * Show an error toast
   */
  error: (message: string, options?: ToastOptions): string | number => {
    return sonnerToast.error(message, options);
  },

  /**
   * Show a warning toast
   */
  warning: (message: string, options?: ToastOptions): string | number => {
    return sonnerToast.warning(message, options);
  },

  /**
   * Show an info toast
   */
  info: (message: string, options?: ToastOptions): string | number => {
    return sonnerToast.info(message, options);
  },

  /**
   * Show a loading toast
   */
  loading: (message: string, options?: ToastOptions): string | number => {
    return sonnerToast.loading(message, options);
  },

  /**
   * Show a promise-based toast
   */
  promise: <T>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string | ((data: T) => string);
      error: string | ((error: Error) => string);
    },
    options?: ToastOptions,
  ): Promise<T> => {
    sonnerToast.promise(promise, { ...messages, ...options });
    return promise;
  },

  /**
   * Show a custom toast
   */
  custom: (
    jsx: (id: number | string) => React.ReactElement,
    options?: ToastOptions,
  ): string | number => {
    return sonnerToast.custom(jsx, options);
  },

  /**
   * Dismiss a specific toast or all toasts
   */
  dismiss: (toastId?: string | number): void => {
    sonnerToast.dismiss(toastId);
  },
};

// ============================================
// API Error Toast Helper
// ============================================

interface ApiError {
  message?: string;
  errors?: Array<{ field: string; message: string }>;
}

/**
 * Show toast for API errors
 *
 * @example
 * ```tsx
 * try {
 *   await api.createUser(data);
 * } catch (error) {
 *   showApiError(error, 'Failed to create user');
 * }
 * ```
 */
export function showApiError(error: unknown, fallbackMessage = 'An error occurred'): void {
  if (error instanceof Error) {
    const apiError = error as Error & ApiError;

    if (apiError.errors?.length && apiError.errors[0]) {
      // Show first validation error
      toast.error(apiError.errors[0].message);
    } else if (apiError.message) {
      toast.error(apiError.message);
    } else {
      toast.error(fallbackMessage);
    }
  } else if (typeof error === 'string') {
    toast.error(error);
  } else {
    toast.error(fallbackMessage);
  }
}

// ============================================
// Confirmation Toast
// ============================================

interface ConfirmToastOptions {
  message: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
}

/**
 * Show a confirmation toast with action buttons
 *
 * @example
 * ```tsx
 * confirmToast({
 *   message: 'Delete user?',
 *   description: 'This action cannot be undone.',
 *   onConfirm: () => deleteUser(userId),
 * });
 * ```
 */
export function confirmToast({
  message,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}: ConfirmToastOptions): string | number {
  const toastOptions: Parameters<typeof sonnerToast>[1] = {
    description,
    action: {
      label: confirmLabel,
      onClick: onConfirm,
    },
  };

  if (onCancel) {
    toastOptions.cancel = {
      label: cancelLabel,
      onClick: onCancel,
    };
  } else {
    toastOptions.cancel = {
      label: cancelLabel,
      onClick: () => {},
    };
  }

  return sonnerToast(message, toastOptions);
}
