import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle, Dimensions } from 'react-native';
import Animated, { SlideInUp, SlideOutUp, Layout } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useToast, ToastConfig, ToastType } from './toast-context';

// Workaround for @types/react version mismatch with react-native-reanimated
// This is a known issue: https://github.com/software-mansion/react-native-reanimated/issues/4905
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const AnimatedView = Animated.View as any;

// ============================================
// Types
// ============================================

interface ToastContainerProps {
  /** Position of toasts */
  position?: 'top' | 'bottom';
  /** Container style */
  containerStyle?: ViewStyle;
  /** Toast style */
  toastStyle?: ViewStyle;
  /** Offset from edges */
  offset?: number;
}

// ============================================
// Toast Icons & Colors
// ============================================

const toastIcons: Record<ToastType, string> = {
  success: '✓',
  error: '✕',
  warning: '!',
  info: 'ℹ',
  loading: '◌',
};

const toastColors: Record<ToastType, { bg: string; border: string; icon: string }> = {
  success: { bg: '#ECFDF5', border: '#10B981', icon: '#10B981' },
  error: { bg: '#FEF2F2', border: '#EF4444', icon: '#EF4444' },
  warning: { bg: '#FFFBEB', border: '#F59E0B', icon: '#F59E0B' },
  info: { bg: '#EFF6FF', border: '#3B82F6', icon: '#3B82F6' },
  loading: { bg: '#F9FAFB', border: '#6B7280', icon: '#6B7280' },
};

// ============================================
// Single Toast Component
// ============================================

interface ToastItemProps {
  toast: ToastConfig;
  onDismiss: () => void;
  style?: ViewStyle | undefined;
}

function ToastItem({ toast, onDismiss, style }: ToastItemProps) {
  const colors = toastColors[toast.type];
  const icon = toastIcons[toast.type];

  return (
    <AnimatedView
      entering={SlideInUp.springify().damping(20)}
      exiting={SlideOutUp.springify().damping(20)}
      layout={Layout.springify()}
      style={[styles.toast, { backgroundColor: colors.bg, borderLeftColor: colors.border }, style]}
    >
      <TouchableOpacity style={styles.toastContent} onPress={onDismiss} activeOpacity={0.8}>
        <View style={[styles.iconContainer, { backgroundColor: colors.border }]}>
          <Text style={styles.icon}>{icon}</Text>
        </View>

        <View style={styles.textContainer}>
          <Text style={styles.message} numberOfLines={2}>
            {toast.message}
          </Text>
          {toast.description && (
            <Text style={styles.description} numberOfLines={2}>
              {toast.description}
            </Text>
          )}
        </View>

        {toast.action && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => {
              toast.action?.onPress();
              onDismiss();
            }}
          >
            <Text style={[styles.actionText, { color: colors.border }]}>{toast.action.label}</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.closeButton} onPress={onDismiss}>
          <Text style={styles.closeText}>×</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    </AnimatedView>
  );
}

// ============================================
// Toast Container Component
// ============================================

/**
 * Container component that renders active toasts
 *
 * @example
 * ```tsx
 * import { ToastContainer } from '@boilerplate/shared-mobile/notifications';
 *
 * function App() {
 *   return (
 *     <ToastProvider>
 *       <Navigation />
 *       <ToastContainer position="top" />
 *     </ToastProvider>
 *   );
 * }
 * ```
 */
export function ToastContainer({
  position = 'top',
  containerStyle,
  toastStyle,
  offset = 16,
}: ToastContainerProps) {
  const { toasts, dismiss } = useToast();
  const insets = useSafeAreaInsets();

  const containerPosition =
    position === 'top' ? { top: insets.top + offset } : { bottom: insets.bottom + offset };

  return (
    <View style={[styles.container, containerPosition, containerStyle]} pointerEvents="box-none">
      {toasts.map((toast) => (
        <ToastItem
          key={toast.id}
          toast={toast}
          onDismiss={() => dismiss(toast.id)}
          style={toastStyle}
        />
      ))}
    </View>
  );
}

// ============================================
// Styles
// ============================================

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    alignItems: 'center',
  },
  toast: {
    width: width - 32,
    maxWidth: 400,
    marginBottom: 8,
    borderRadius: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  toastContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  iconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  icon: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  textContainer: {
    flex: 1,
  },
  message: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  description: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  actionButton: {
    marginLeft: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  closeButton: {
    marginLeft: 8,
    padding: 4,
  },
  closeText: {
    fontSize: 20,
    color: '#9CA3AF',
    fontWeight: '300',
  },
});
