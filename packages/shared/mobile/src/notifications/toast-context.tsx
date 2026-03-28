import React, { createContext, useContext, useReducer, useCallback, useRef } from 'react';

// ============================================
// Types
// ============================================

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'loading';

export interface ToastConfig {
  id: string;
  type: ToastType;
  message: string;
  description?: string;
  duration?: number;
  action?: {
    label: string;
    onPress: () => void;
  };
}

export interface ToastState {
  toasts: ToastConfig[];
}

type ToastAction =
  | { type: 'ADD_TOAST'; payload: ToastConfig }
  | { type: 'REMOVE_TOAST'; payload: string }
  | { type: 'CLEAR_ALL' };

// ============================================
// Context
// ============================================

interface ToastContextValue {
  toasts: ToastConfig[];
  show: (config: Omit<ToastConfig, 'id'>) => string;
  success: (
    message: string,
    options?: Partial<Omit<ToastConfig, 'id' | 'type' | 'message'>>,
  ) => string;
  error: (
    message: string,
    options?: Partial<Omit<ToastConfig, 'id' | 'type' | 'message'>>,
  ) => string;
  warning: (
    message: string,
    options?: Partial<Omit<ToastConfig, 'id' | 'type' | 'message'>>,
  ) => string;
  info: (
    message: string,
    options?: Partial<Omit<ToastConfig, 'id' | 'type' | 'message'>>,
  ) => string;
  loading: (
    message: string,
    options?: Partial<Omit<ToastConfig, 'id' | 'type' | 'message'>>,
  ) => string;
  dismiss: (id?: string) => void;
  update: (id: string, config: Partial<ToastConfig>) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

// ============================================
// Reducer
// ============================================

function toastReducer(state: ToastState, action: ToastAction): ToastState {
  switch (action.type) {
    case 'ADD_TOAST':
      return {
        ...state,
        toasts: [...state.toasts, action.payload],
      };
    case 'REMOVE_TOAST':
      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== action.payload),
      };
    case 'CLEAR_ALL':
      return {
        ...state,
        toasts: [],
      };
    default:
      return state;
  }
}

// ============================================
// Provider
// ============================================

interface ToastProviderProps {
  children: React.ReactNode;
  /** Maximum number of toasts to show at once (default: 3) */
  maxToasts?: number;
}

/**
 * Toast notification provider for React Native
 *
 * @example
 * ```tsx
 * import { ToastProvider, ToastContainer } from '@boilerplate/shared-mobile/notifications';
 *
 * function App() {
 *   return (
 *     <ToastProvider>
 *       <Navigation />
 *       <ToastContainer />
 *     </ToastProvider>
 *   );
 * }
 * ```
 */
export function ToastProvider({ children, maxToasts = 3 }: ToastProviderProps) {
  const [state, dispatch] = useReducer(toastReducer, { toasts: [] });
  const timeoutRefs = useRef<Map<string, NodeJS.Timeout>>(new Map());

  const generateId = () => `toast-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  const scheduleRemoval = useCallback((id: string, duration: number) => {
    const timeout = setTimeout(() => {
      dispatch({ type: 'REMOVE_TOAST', payload: id });
      timeoutRefs.current.delete(id);
    }, duration);
    timeoutRefs.current.set(id, timeout);
  }, []);

  const show = useCallback(
    (config: Omit<ToastConfig, 'id'>): string => {
      const id = generateId();
      const duration = config.duration ?? (config.type === 'loading' ? 0 : 4000);

      // Remove oldest toast if at max
      if (state.toasts.length >= maxToasts) {
        const oldestToast = state.toasts[0];
        if (oldestToast) {
          dispatch({ type: 'REMOVE_TOAST', payload: oldestToast.id });
          const oldTimeout = timeoutRefs.current.get(oldestToast.id);
          if (oldTimeout) {
            clearTimeout(oldTimeout);
            timeoutRefs.current.delete(oldestToast.id);
          }
        }
      }

      dispatch({ type: 'ADD_TOAST', payload: { ...config, id, duration } });

      // Auto-dismiss (except for loading toasts with duration 0)
      if (duration > 0) {
        scheduleRemoval(id, duration);
      }

      return id;
    },
    [state.toasts.length, maxToasts, scheduleRemoval],
  );

  const dismiss = useCallback((id?: string) => {
    if (id) {
      dispatch({ type: 'REMOVE_TOAST', payload: id });
      const timeout = timeoutRefs.current.get(id);
      if (timeout) {
        clearTimeout(timeout);
        timeoutRefs.current.delete(id);
      }
    } else {
      dispatch({ type: 'CLEAR_ALL' });
      timeoutRefs.current.forEach((timeout) => clearTimeout(timeout));
      timeoutRefs.current.clear();
    }
  }, []);

  const update = useCallback(
    (id: string, config: Partial<ToastConfig>) => {
      dispatch({ type: 'REMOVE_TOAST', payload: id });
      const existingToast = state.toasts.find((t) => t.id === id);
      if (existingToast) {
        const newId = generateId();
        dispatch({
          type: 'ADD_TOAST',
          payload: { ...existingToast, ...config, id: newId },
        });

        // Reschedule removal
        const timeout = timeoutRefs.current.get(id);
        if (timeout) {
          clearTimeout(timeout);
          timeoutRefs.current.delete(id);
        }

        const duration = config.duration ?? existingToast.duration ?? 4000;
        if (duration > 0) {
          scheduleRemoval(newId, duration);
        }
      }
    },
    [state.toasts, scheduleRemoval],
  );

  const success = useCallback(
    (message: string, options?: Partial<Omit<ToastConfig, 'id' | 'type' | 'message'>>) =>
      show({ type: 'success', message, ...options }),
    [show],
  );

  const error = useCallback(
    (message: string, options?: Partial<Omit<ToastConfig, 'id' | 'type' | 'message'>>) =>
      show({ type: 'error', message, ...options }),
    [show],
  );

  const warning = useCallback(
    (message: string, options?: Partial<Omit<ToastConfig, 'id' | 'type' | 'message'>>) =>
      show({ type: 'warning', message, ...options }),
    [show],
  );

  const info = useCallback(
    (message: string, options?: Partial<Omit<ToastConfig, 'id' | 'type' | 'message'>>) =>
      show({ type: 'info', message, ...options }),
    [show],
  );

  const loading = useCallback(
    (message: string, options?: Partial<Omit<ToastConfig, 'id' | 'type' | 'message'>>) =>
      show({ type: 'loading', message, duration: 0, ...options }),
    [show],
  );

  return (
    <ToastContext.Provider
      value={{
        toasts: state.toasts,
        show,
        success,
        error,
        warning,
        info,
        loading,
        dismiss,
        update,
      }}
    >
      {children}
    </ToastContext.Provider>
  );
}

// ============================================
// Hook
// ============================================

/**
 * Hook to show toast notifications
 *
 * @example
 * ```tsx
 * import { useToast } from '@boilerplate/shared-mobile/notifications';
 *
 * function MyScreen() {
 *   const { success, error, loading, dismiss } = useToast();
 *
 *   const handleSave = async () => {
 *     const loadingId = loading('Saving...');
 *     try {
 *       await save();
 *       dismiss(loadingId);
 *       success('Saved successfully!');
 *     } catch (e) {
 *       dismiss(loadingId);
 *       error('Failed to save');
 *     }
 *   };
 *
 *   return <Button title="Save" onPress={handleSave} />;
 * }
 * ```
 */
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
