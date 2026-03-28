/**
 * Mobile Error Boundary
 *
 * React Error Boundary for React Native applications.
 * Catches JavaScript errors in child components and displays fallback UI.
 *
 * @example
 * // Basic usage
 * <ErrorBoundary fallback={<ErrorScreen onRetry={() => {}} />}>
 *   <App />
 * </ErrorBoundary>
 *
 * @example
 * // With custom fallback and error handler
 * <ErrorBoundary
 *   FallbackComponent={CustomErrorScreen}
 *   onError={(error, info) => logToAnalytics(error)}
 *   onReset={() => navigation.reset()}
 * >
 *   <App />
 * </ErrorBoundary>
 */

import React, { Component, type ReactNode, type ReactElement, useCallback, useState } from 'react';
import type { ErrorBoundaryConfig, ErrorFallbackProps } from '@boilerplate/types';
import { ErrorScreen } from './error-screen';

// ============================================
// Types
// ============================================

interface ErrorBoundaryProps extends ErrorBoundaryConfig<React.ComponentType<ErrorFallbackProps>> {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

// ============================================
// Default Fallback Component
// ============================================

/**
 * Default error fallback UI for mobile
 */
export function DefaultErrorFallback({
  error: _error,
  resetErrorBoundary,
}: ErrorFallbackProps): ReactElement {
  // Note: error is available but not displayed for security
  // In development, you may want to show error.message
  return (
    <ErrorScreen
      title="Bir şeyler yanlış gitti"
      message="Uygulama beklenmeyen bir hata ile karşılaştı."
      onRetry={resetErrorBoundary}
      retryText="Tekrar Dene"
    />
  );
}

// ============================================
// Error Boundary Class Component
// ============================================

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

    // Log to console (sanitized - only in dev)
    if (logToConsole && nodeEnv === 'development') {
      console.error('ErrorBoundary caught an error:', {
        message: error.message,
        name: error.name,
        componentStack: errorInfo.componentStack,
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

  override render(): ReactNode {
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
 * Throws error to be caught by nearest ErrorBoundary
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
 * const SafeScreen = withErrorBoundary(RiskyScreen, {
 *   FallbackComponent: CustomFallback,
 *   onError: logError,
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
  children: ReactNode;
  onError?: ((error: Error, context?: Record<string, unknown>) => void) | undefined;
}): ReactElement {
  const reportError = useCallback(
    (error: Error, context?: Record<string, unknown>) => {
      const nodeEnv = process.env['NODE_ENV'];

      // Log sanitized error (only in dev)
      if (nodeEnv === 'development') {
        console.error('Reported error:', {
          message: error.message,
          name: error.name,
          context: context ? JSON.stringify(context) : undefined,
        });
      }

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
