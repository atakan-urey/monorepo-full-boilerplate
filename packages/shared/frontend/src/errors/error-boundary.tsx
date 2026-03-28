'use client';

/**
 * Error Boundary Component
 *
 * Catches React rendering errors and displays a fallback UI.
 * Also provides useErrorHandler hook for functional components.
 *
 * @example
 * // Wrap your app or specific components
 * <ErrorBoundary fallback={ErrorFallback}>
 *   <App />
 * </ErrorBoundary>
 *
 * @example
 * // Use hook for imperative error handling
 * const handleError = useErrorHandler();
 * try {
 *   await riskyOperation();
 * } catch (error) {
 *   handleError(error);
 * }
 */

import React, { Component, useCallback, useState, type ReactElement } from 'react';
import type { ErrorFallbackProps, ErrorBoundaryConfig } from '@boilerplate/types';

// ============================================
// Default Fallback Component
// ============================================

/**
 * Simple default fallback UI
 */
export function DefaultErrorFallback({
  error,
  resetErrorBoundary,
}: ErrorFallbackProps): React.ReactElement {
  const isDev = process.env['NODE_ENV'] === 'development';

  return (
    <div
      role="alert"
      className="flex min-h-[200px] flex-col items-center justify-center p-8 text-center"
    >
      <h2 className="text-destructive mb-2 text-lg font-semibold">Bir şeyler yanlış gitti</h2>
      <p className="text-muted-foreground mb-4 text-sm">
        Beklenmeyen bir hata oluştu. Lütfen sayfayı yenileyin veya daha sonra tekrar deneyin.
      </p>
      <button
        onClick={resetErrorBoundary}
        className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-md px-4 py-2 text-sm font-medium"
      >
        Tekrar Dene
      </button>
      {isDev && (
        <pre className="bg-muted mt-4 max-w-full overflow-auto rounded p-2 text-left text-xs">
          {error.message}
        </pre>
      )}
    </div>
  );
}

// ============================================
// Error Boundary Class Component
// ============================================

interface ErrorBoundaryProps extends ErrorBoundaryConfig<React.ComponentType<ErrorFallbackProps>> {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * Error Boundary Component
 *
 * Catches JavaScript errors in child component tree,
 * logs them, and displays a fallback UI.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  static defaultProps: Partial<ErrorBoundaryProps> = {
    logToConsole: true,
    reportToCrashService: false,
  };

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  override componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    const { onError, logToConsole } = this.props;
    const nodeEnv = process.env['NODE_ENV'];

    // Log to console (sanitized)
    if (logToConsole) {
      console.error('ErrorBoundary caught an error:', {
        message: error.message,
        name: error.name,
        // Only include component stack in development
        ...(nodeEnv === 'development' && {
          componentStack: errorInfo.componentStack,
        }),
      });
    }

    // Call custom error handler
    if (onError) {
      onError(error, { componentStack: errorInfo.componentStack ?? undefined });
    }
  }

  resetErrorBoundary = (): void => {
    const { onReset } = this.props;

    if (onReset) {
      onReset();
    }

    this.setState({ hasError: false, error: null });
  };

  override render(): React.ReactNode {
    const { hasError, error } = this.state;
    const { children, FallbackComponent } = this.props;

    if (hasError && error) {
      const Fallback = FallbackComponent || DefaultErrorFallback;
      return <Fallback error={error} resetErrorBoundary={this.resetErrorBoundary} />;
    }

    return children;
  }
}

// ============================================
// Hook for Functional Components
// ============================================

/**
 * Hook for handling errors in functional components
 *
 * @example
 * const handleError = useErrorHandler();
 *
 * const fetchData = async () => {
 *   try {
 *     const data = await api.get('/data');
 *     setData(data);
 *   } catch (error) {
 *     handleError(error);
 *   }
 * };
 */
export function useErrorHandler(): (error: Error | unknown) => void {
  const [, setError] = useState<Error | null>(null);

  return useCallback((error: Error | unknown) => {
    setError(() => {
      // This will be caught by the nearest ErrorBoundary
      throw error instanceof Error ? error : new Error(String(error));
    });
  }, []);
}

// ============================================
// Higher-Order Component
// ============================================

/**
 * HOC to wrap a component with ErrorBoundary
 *
 * @example
 * const SafeComponent = withErrorBoundary(RiskyComponent, {
 *   FallbackComponent: CustomFallback,
 * });
 */
export function withErrorBoundary<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  config?: ErrorBoundaryConfig<React.ComponentType<ErrorFallbackProps>>,
): React.ComponentType<P> {
  const displayName = WrappedComponent.displayName || WrappedComponent.name || 'Component';

  const WithErrorBoundary = (props: P): ReactElement => (
    <ErrorBoundary {...config}>
      <WrappedComponent {...props} />
    </ErrorBoundary>
  );

  WithErrorBoundary.displayName = `withErrorBoundary(${displayName})`;

  return WithErrorBoundary;
}

// ============================================
// Context for Error Reporting
// ============================================

interface ErrorContextValue {
  reportError: (error: Error, context?: Record<string, unknown>) => void;
}

const ErrorContext = React.createContext<ErrorContextValue | null>(null);

/**
 * Provider for error reporting functionality
 */
export function ErrorReportProvider({
  children,
  onError,
}: {
  children: React.ReactNode;
  onError?: ((error: Error, context?: Record<string, unknown>) => void) | undefined;
}): ReactElement {
  const reportError = useCallback(
    (error: Error, context?: Record<string, unknown>) => {
      // Log sanitized error
      console.error('Reported error:', {
        message: error.message,
        name: error.name,
        context: context ? JSON.stringify(context) : undefined,
      });

      // Call custom handler
      if (onError) {
        onError(error, context);
      }
    },
    [onError],
  );

  return <ErrorContext.Provider value={{ reportError }}>{children}</ErrorContext.Provider>;
}

/**
 * Hook to access error reporting
 */
export function useErrorReport(): ErrorContextValue {
  const context = React.useContext(ErrorContext);
  if (!context) {
    throw new Error('useErrorReport must be used within ErrorReportProvider');
  }
  return context;
}
