/**
 * Mobile Error Screen Components
 *
 * Full-screen and inline error displays for React Native.
 * Uses platform-native styling (no external dependencies).
 *
 * @example
 * // Full screen error
 * <ErrorScreen
 *   title="Bir şeyler yanlış gitti"
 *   message="Lütfen tekrar deneyin"
 *   onRetry={handleRetry}
 * />
 *
 * @example
 * // Inline error alert
 * <ErrorAlert
 *   error={safeError}
 *   onDismiss={() => setError(null)}
 * />
 */

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import type { SafeApiError } from '@boilerplate/types';
import { getDisplayMessage, isErrorType, getRequestId } from './error-sanitizer';

// ============================================
// Types
// ============================================

export interface ErrorScreenProps {
  /** Error title */
  title?: string;
  /** Error message */
  message?: string;
  /** Retry callback */
  onRetry?: () => void;
  /** Go home/back callback */
  onGoBack?: () => void;
  /** Custom retry button text */
  retryText?: string;
  /** Custom go back button text */
  goBackText?: string;
  /** Show request ID for support */
  requestId?: string;
  /** Custom styles */
  style?: ViewStyle;
}

export interface ErrorAlertProps {
  /** The safe error to display */
  error: SafeApiError;
  /** Dismiss callback */
  onDismiss?: () => void;
  /** Retry callback */
  onRetry?: () => void;
  /** Show request ID */
  showRequestId?: boolean;
  /** Custom styles */
  style?: ViewStyle;
}

export interface ErrorBannerProps {
  /** The safe error to display */
  error: SafeApiError;
  /** Dismiss callback */
  onDismiss?: () => void;
  /** Retry callback */
  onRetry?: () => void;
  /** Custom styles */
  style?: ViewStyle;
}

// ============================================
// Full-Screen Error Component
// ============================================

/**
 * Full-screen error display
 * Use for critical errors that block app functionality
 */
export function ErrorScreen({
  title = 'Bir şeyler yanlış gitti',
  message = 'Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.',
  onRetry,
  onGoBack,
  retryText = 'Tekrar Dene',
  goBackText = 'Geri Dön',
  requestId,
  style,
}: ErrorScreenProps): React.ReactElement {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>⚠️</Text>
      </View>

      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>

      {requestId && <Text style={styles.requestId}>Referans: {requestId}</Text>}

      <View style={styles.buttonContainer}>
        {onRetry && (
          <TouchableOpacity style={styles.primaryButton} onPress={onRetry} activeOpacity={0.8}>
            <Text style={styles.primaryButtonText}>{retryText}</Text>
          </TouchableOpacity>
        )}

        {onGoBack && (
          <TouchableOpacity style={styles.secondaryButton} onPress={onGoBack} activeOpacity={0.8}>
            <Text style={styles.secondaryButtonText}>{goBackText}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

// ============================================
// Error Alert Component (Inline)
// ============================================

/**
 * Inline error alert
 * Use for form errors or section errors
 */
export function ErrorAlert({
  error,
  onDismiss,
  onRetry,
  showRequestId = false,
  style,
}: ErrorAlertProps): React.ReactElement {
  const message = getDisplayMessage(error);
  const title = getErrorTitle(error);
  const requestId = showRequestId ? getRequestId(error) : undefined;

  return (
    <View style={[styles.alertContainer, style]}>
      <View style={styles.alertContent}>
        <Text style={styles.alertIcon}>⚠️</Text>
        <View style={styles.alertTextContainer}>
          <Text style={styles.alertTitle}>{title}</Text>
          <Text style={styles.alertMessage}>{message}</Text>
          {requestId && <Text style={styles.alertRequestId}>Referans: {requestId}</Text>}
        </View>
        {onDismiss && (
          <TouchableOpacity onPress={onDismiss} style={styles.dismissButton}>
            <Text style={styles.dismissText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {onRetry && (
        <TouchableOpacity onPress={onRetry} style={styles.alertRetryButton} activeOpacity={0.7}>
          <Text style={styles.alertRetryText}>Tekrar Dene</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ============================================
// Error Banner Component
// ============================================

/**
 * Banner-style error display
 * Use for app-wide notifications
 */
export function ErrorBanner({
  error,
  onDismiss,
  onRetry,
  style,
}: ErrorBannerProps): React.ReactElement {
  const message = getDisplayMessage(error);

  return (
    <View style={[styles.bannerContainer, style]}>
      <View style={styles.bannerContent}>
        <Text style={styles.bannerIcon}>⚠️</Text>
        <Text style={styles.bannerMessage} numberOfLines={2}>
          {message}
        </Text>
      </View>
      <View style={styles.bannerActions}>
        {onRetry && (
          <TouchableOpacity onPress={onRetry} activeOpacity={0.7}>
            <Text style={styles.bannerRetryText}>Tekrar Dene</Text>
          </TouchableOpacity>
        )}
        {onDismiss && (
          <TouchableOpacity onPress={onDismiss} style={styles.bannerDismiss}>
            <Text style={styles.dismissText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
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
  if (isErrorType(error, 'network')) {
    return 'Bağlantı Hatası';
  }
  if (isErrorType(error, 'server')) {
    return 'Sunucu Hatası';
  }
  return 'Hata';
}

// ============================================
// Styles
// ============================================

const styles = StyleSheet.create({
  // Full-screen error styles
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#ffffff',
  } as ViewStyle,

  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  } as ViewStyle,

  icon: {
    fontSize: 40,
  } as TextStyle,

  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 8,
  } as TextStyle,

  message: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 16,
  } as TextStyle,

  requestId: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 16,
  } as TextStyle,

  buttonContainer: {
    marginTop: 32,
    gap: 12,
    width: '100%',
    maxWidth: 280,
  } as ViewStyle,

  primaryButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
  } as ViewStyle,

  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  } as TextStyle,

  secondaryButton: {
    backgroundColor: '#F3F4F6',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
  } as ViewStyle,

  secondaryButtonText: {
    color: '#4B5563',
    fontSize: 16,
    fontWeight: '500',
  } as TextStyle,

  // Alert styles
  alertContainer: {
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 12,
  } as ViewStyle,

  alertContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  } as ViewStyle,

  alertIcon: {
    fontSize: 16,
    marginRight: 8,
  } as TextStyle,

  alertTextContainer: {
    flex: 1,
  } as ViewStyle,

  alertTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#991B1B',
    marginBottom: 4,
  } as TextStyle,

  alertMessage: {
    fontSize: 13,
    color: '#B91C1C',
    lineHeight: 18,
  } as TextStyle,

  alertRequestId: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 8,
  } as TextStyle,

  dismissButton: {
    padding: 4,
  } as ViewStyle,

  dismissText: {
    fontSize: 16,
    color: '#B91C1C',
  } as TextStyle,

  alertRetryButton: {
    marginTop: 12,
    alignSelf: 'flex-start',
  } as ViewStyle,

  alertRetryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#B91C1C',
  } as TextStyle,

  // Banner styles
  bannerContainer: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  } as ViewStyle,

  bannerContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  } as ViewStyle,

  bannerIcon: {
    fontSize: 16,
    marginRight: 8,
  } as TextStyle,

  bannerMessage: {
    flex: 1,
    fontSize: 13,
    color: '#991B1B',
  } as TextStyle,

  bannerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  } as ViewStyle,

  bannerRetryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#991B1B',
  } as TextStyle,

  bannerDismiss: {
    padding: 4,
  } as ViewStyle,
});
