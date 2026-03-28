/**
 * Notification Types - Shared across all platforms
 */

import type { ID, Timestamps } from './common';

/**
 * Notification type
 */
export type NotificationType =
  | 'info'
  | 'success'
  | 'warning'
  | 'error'
  | 'system'
  | 'marketing'
  | 'transactional';

/**
 * Notification channel
 */
export type NotificationChannel = 'push' | 'email' | 'sms' | 'in_app';

/**
 * Notification priority
 */
export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent';

/**
 * Notification status
 */
export type NotificationStatus = 'pending' | 'sent' | 'delivered' | 'read' | 'failed';

/**
 * Notification entity
 */
export interface Notification extends Timestamps {
  id: ID;
  userId: ID;
  type: NotificationType;
  channel: NotificationChannel;
  priority: NotificationPriority;
  status: NotificationStatus;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  imageUrl?: string;
  actionUrl?: string;
  readAt?: string;
  sentAt?: string;
  expiresAt?: string;
}

/**
 * Create notification request
 */
export interface CreateNotificationRequest {
  userId: ID;
  type: NotificationType;
  channels: NotificationChannel[];
  priority?: NotificationPriority;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  imageUrl?: string;
  actionUrl?: string;
  scheduledAt?: string;
  expiresAt?: string;
}

/**
 * Push notification payload (for mobile)
 */
export interface PushNotificationPayload {
  title: string;
  body: string;
  data?: Record<string, unknown>;
  imageUrl?: string;
  badge?: number;
  sound?: string;
  channelId?: string;
  priority?: 'default' | 'high';
}

/**
 * Notification preferences
 */
export interface NotificationPreferences {
  push: {
    enabled: boolean;
    marketing: boolean;
    transactional: boolean;
    system: boolean;
  };
  email: {
    enabled: boolean;
    marketing: boolean;
    transactional: boolean;
    digest: 'none' | 'daily' | 'weekly';
  };
  sms: {
    enabled: boolean;
    transactional: boolean;
  };
}

/**
 * In-app notification for UI
 */
export interface InAppNotification {
  id: string;
  type: 'toast' | 'banner' | 'modal';
  severity: 'info' | 'success' | 'warning' | 'error';
  title?: string;
  message: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
  dismissible?: boolean;
}
