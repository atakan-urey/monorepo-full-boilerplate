'use client';

/**
 * Error Display Components
 *
 * Reusable components for displaying errors to users.
 * All components use sanitized error data.
 *
 * @example
 * <ErrorAlert error={apiError} onRetry={handleRetry} />
 *
 * @example
 * <FullPageError error={criticalError} reset={resetApp} />
 */

import { useEffect, useState, type ReactElement } from 'react';
import type { SafeApiError, ErrorDisplayProps } from '@boilerplate/types';
import { getDisplayMessage, isErrorType } from './error-sanitizer';

// ============================================
// Icons (inline SVGs to avoid dependencies)
// ============================================

const AlertCircleIcon = ({ className = 'h-5 w-5' }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);

const XIcon = ({ className = 'h-4 w-4' }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const RefreshIcon = ({ className = 'h-4 w-4' }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
    <path d="M21 3v5h-5" />
    <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
    <path d="M8 16H3v5" />
  </svg>
);

// ============================================
// Error Alert Component
// ============================================

export interface ErrorAlertProps extends Omit<ErrorDisplayProps, 'variant'> {
  className?: string | undefined;
}

/**
 * Inline error alert component
 * Use for form errors, section errors, etc.
 */
export function ErrorAlert({
  error,
  onDismiss,
  onRetry,
  showRequestId = false,
  title,
  className = '',
}: ErrorAlertProps): ReactElement {
  const message = getDisplayMessage(error);
  const errorTitle = title || getErrorTitle(error);

  return (
    <div
      role="alert"
      className={`border-destructive/50 bg-destructive/10 relative rounded-lg border p-4 ${className}`}
    >
      <div className="flex items-start gap-3">
        <AlertCircleIcon className="text-destructive mt-0.5 h-5 w-5 shrink-0" />
        <div className="flex-1">
          <h5 className="text-destructive font-medium">{errorTitle}</h5>
          <p className="text-destructive/90 mt-1 text-sm">{message}</p>
          {showRequestId && error.error.requestId && (
            <p className="text-muted-foreground mt-2 text-xs">Referans: {error.error.requestId}</p>
          )}
          {(onRetry || onDismiss) && (
            <div className="mt-3 flex gap-2">
              {onRetry && (
                <button
                  onClick={onRetry}
                  className="text-destructive inline-flex items-center gap-1 text-sm font-medium hover:underline"
                >
                  <RefreshIcon className="h-3.5 w-3.5" />
                  Tekrar Dene
                </button>
              )}
            </div>
          )}
        </div>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="text-destructive/70 hover:text-destructive"
            aria-label="Kapat"
          >
            <XIcon className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

// ============================================
// Error Toast Component
// ============================================

export interface ErrorToastProps {
  error: SafeApiError;
  onDismiss?: (() => void) | undefined;
  autoDismissMs?: number | undefined;
}

/**
 * Toast notification for errors
 * Use for non-blocking error messages
 */
export function ErrorToast({
  error,
  onDismiss,
  autoDismissMs = 5000,
}: ErrorToastProps): ReactElement {
  const message = getDisplayMessage(error);

  useEffect(() => {
    if (autoDismissMs > 0 && onDismiss) {
      const timer = setTimeout(onDismiss, autoDismissMs);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [autoDismissMs, onDismiss]);

  return (
    <div
      role="alert"
      className="border-destructive/30 bg-background flex items-center gap-3 rounded-lg border p-4 shadow-lg"
    >
      <AlertCircleIcon className="text-destructive h-5 w-5 shrink-0" />
      <p className="flex-1 text-sm">{message}</p>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="text-muted-foreground hover:text-foreground"
          aria-label="Kapat"
        >
          <XIcon className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

// ============================================
// Full Page Error Component
// ============================================

export interface FullPageErrorProps {
  error: SafeApiError;
  reset?: (() => void) | undefined;
  showRequestId?: boolean | undefined;
  title?: string | undefined;
}

/**
 * Full-page error display
 * Use for critical errors that block the entire page
 */
export function FullPageError({
  error,
  reset,
  showRequestId = true,
  title,
}: FullPageErrorProps): ReactElement {
  const message = getDisplayMessage(error);
  const errorTitle = title || getErrorTitle(error);

  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center p-8 text-center">
      <div className="bg-destructive/10 mb-4 rounded-full p-3">
        <AlertCircleIcon className="text-destructive h-8 w-8" />
      </div>
      <h1 className="mb-2 text-xl font-semibold">{errorTitle}</h1>
      <p className="text-muted-foreground mb-4 max-w-md">{message}</p>
      {showRequestId && error.error.requestId && (
        <p className="text-muted-foreground mb-4 text-xs">
          Hata Referansı: <code className="bg-muted rounded px-1">{error.error.requestId}</code>
        </p>
      )}
      <div className="flex gap-3">
        {reset && (
          <button
            onClick={reset}
            className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium"
          >
            <RefreshIcon className="h-4 w-4" />
            Tekrar Dene
          </button>
        )}
        <a
          href="/"
          className="border-input bg-background hover:bg-accent inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium"
        >
          Ana Sayfaya Dön
        </a>
      </div>
    </div>
  );
}

// ============================================
// Error Banner Component
// ============================================

export interface ErrorBannerProps {
  error: SafeApiError;
  onDismiss?: (() => void) | undefined;
  onRetry?: (() => void) | undefined;
}

/**
 * Banner-style error display
 * Use for site-wide notifications
 */
export function ErrorBanner({ error, onDismiss, onRetry }: ErrorBannerProps): ReactElement {
  const message = getDisplayMessage(error);

  return (
    <div className="border-destructive/30 bg-destructive/10 border-b px-4 py-3">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <AlertCircleIcon className="text-destructive h-5 w-5 shrink-0" />
          <p className="text-destructive text-sm">{message}</p>
        </div>
        <div className="flex items-center gap-2">
          {onRetry && (
            <button
              onClick={onRetry}
              className="text-destructive text-sm font-medium hover:underline"
            >
              Tekrar Dene
            </button>
          )}
          {onDismiss && (
            <button
              onClick={onDismiss}
              className="text-destructive/70 hover:text-destructive"
              aria-label="Kapat"
            >
              <XIcon className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================
// Helper Functions
// ============================================

/**
 * Get appropriate error title based on error type
 */
function getErrorTitle(error: SafeApiError): string {
  if (isErrorType(error, 'auth')) {
    return 'Kimlik Doğrulama Hatası';
  }
  if (isErrorType(error, 'validation')) {
    return 'Doğrulama Hatası';
  }
  if (isErrorType(error, 'notFound')) {
    return 'Bulunamadı';
  }
  if (isErrorType(error, 'rateLimit')) {
    return 'Çok Fazla İstek';
  }
  if (isErrorType(error, 'server')) {
    return 'Sunucu Hatası';
  }
  return 'Hata';
}

// ============================================
// Unified Error Display
// ============================================

/**
 * Unified error display component that renders the appropriate variant
 */
export function ErrorDisplay({
  error,
  variant = 'alert',
  onDismiss,
  onRetry,
  showRequestId,
  title,
  autoDismissMs = 0,
}: ErrorDisplayProps): ReactElement | null {
  const [visible, setVisible] = useState(true);

  const handleDismiss = () => {
    setVisible(false);
    onDismiss?.();
  };

  if (!visible) return null;

  switch (variant) {
    case 'toast':
      return <ErrorToast error={error} onDismiss={handleDismiss} autoDismissMs={autoDismissMs} />;
    case 'fullPage':
      return (
        <FullPageError error={error} reset={onRetry} showRequestId={showRequestId} title={title} />
      );
    case 'banner':
      return <ErrorBanner error={error} onDismiss={handleDismiss} onRetry={onRetry} />;
    case 'alert':
    case 'inline':
    default:
      return (
        <ErrorAlert
          error={error}
          onDismiss={handleDismiss}
          onRetry={onRetry}
          showRequestId={showRequestId}
          title={title}
        />
      );
  }
}
