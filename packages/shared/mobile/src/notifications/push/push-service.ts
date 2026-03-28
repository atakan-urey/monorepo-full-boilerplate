import { Platform } from 'react-native';
import type { AxiosInstance } from 'axios';
import { secureStorage } from '../../storage/secure-storage';
import { STORAGE_KEYS } from '../../storage/storage-keys';
import { getInstallationId } from '../../lib/device-info';

// Dynamic import type for expo-notifications (optional peer dep)
type NotificationsModule = {
  getPermissionsAsync: () => Promise<{ status: string; granted: boolean }>;
  requestPermissionsAsync: () => Promise<{ status: string; granted: boolean }>;
  getExpoPushTokenAsync: (options?: { projectId?: string }) => Promise<{ data: string }>;
  setNotificationChannelAsync: (
    channelId: string,
    channel: {
      name: string;
      importance: number;
      vibrationPattern?: number[];
      lightColor?: string;
    },
  ) => Promise<unknown>;
  setBadgeCountAsync: (count: number) => Promise<boolean>;
  AndroidImportance?: {
    MAX: number;
  };
};

export interface PushNotificationConfig {
  /** Notification channel name (Android). Default: 'default' */
  channelName?: string;
  /** Notification channel ID (Android). Default: 'default' */
  channelId?: string;
  /** Default notification color (hex). e.g. '#3B82F6' */
  defaultColor?: string;
  /** Backend endpoint for token registration. e.g. '/push/register-token' */
  registerEndpoint?: string;
  /** Backend endpoint for token unregistration. e.g. '/push/unregister-token' */
  unregisterEndpoint?: string;
  /** Axios instance to use. Falls back to getApiClient() if not provided */
  apiClient?: AxiosInstance;
  /** Expo project ID for push token (required for EAS builds) */
  projectId?: string;
}

export interface PushNotificationService {
  initialize: () => Promise<boolean>;
  getToken: () => Promise<string | null>;
  registerWithBackend: (userId: string) => Promise<void>;
  unregisterFromBackend: () => Promise<void>;
  setBadgeCount: (count: number) => Promise<void>;
  clearBadgeCount: () => Promise<void>;
}

async function loadNotifications(): Promise<NotificationsModule> {
  try {
    const mod = (await import('expo-notifications')) as NotificationsModule;
    return mod;
  } catch {
    throw new Error(
      'expo-notifications is not installed. Install it with: npx expo install expo-notifications',
    );
  }
}

function getClient(config: PushNotificationConfig): AxiosInstance {
  if (config.apiClient) return config.apiClient;

  // Lazy import to avoid circular dependency issues
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { getApiClient } = require('../../lib/axios') as {
    getApiClient: () => AxiosInstance;
  };
  return getApiClient();
}

export function createPushNotificationService(
  config: PushNotificationConfig = {},
): PushNotificationService {
  const {
    channelName = 'default',
    channelId = 'default',
    defaultColor = '#3B82F6',
    registerEndpoint = '/push/register-token',
    unregisterEndpoint = '/push/unregister-token',
    projectId,
  } = config;

  const initialize = async (): Promise<boolean> => {
    try {
      const Notifications = await loadNotifications();

      // Check existing permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();

      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        return false;
      }

      // Create notification channel on Android
      if (Platform.OS === 'android' && Notifications.setNotificationChannelAsync) {
        const importance = Notifications.AndroidImportance?.MAX ?? 5;

        await Notifications.setNotificationChannelAsync(channelId, {
          name: channelName,
          importance,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: defaultColor,
        });
      }

      return true;
    } catch (error) {
      console.warn('[PushService] initialize failed:', error);
      return false;
    }
  };

  const getToken = async (): Promise<string | null> => {
    try {
      // Check cached token first
      const cached = await secureStorage.get<string>(STORAGE_KEYS.PUSH_TOKEN);
      if (cached) return cached;

      const Notifications = await loadNotifications();

      const tokenOptions: { projectId?: string } = {};
      if (projectId) {
        tokenOptions.projectId = projectId;
      }

      const { data: token } = await Notifications.getExpoPushTokenAsync(tokenOptions);

      // Cache the token
      await secureStorage.set(STORAGE_KEYS.PUSH_TOKEN, token);

      return token;
    } catch (error) {
      console.warn('[PushService] getToken failed:', error);
      return null;
    }
  };

  const registerWithBackend = async (userId: string): Promise<void> => {
    const token = await getToken();
    if (!token) {
      console.warn('[PushService] No push token available for registration');
      return;
    }

    const deviceId = await getInstallationId();
    const platform = Platform.OS;

    const client = getClient(config);
    await client.post(registerEndpoint, {
      token,
      platform,
      deviceId,
      userId,
    });
  };

  const unregisterFromBackend = async (): Promise<void> => {
    try {
      const token = await secureStorage.get<string>(STORAGE_KEYS.PUSH_TOKEN);
      if (!token) return;

      const client = getClient(config);
      await client.post(unregisterEndpoint, { token });

      // Remove cached token
      await secureStorage.remove(STORAGE_KEYS.PUSH_TOKEN);
    } catch (error) {
      console.warn('[PushService] unregisterFromBackend failed:', error);
      // Still remove local token even if backend call fails
      await secureStorage.remove(STORAGE_KEYS.PUSH_TOKEN);
    }
  };

  const setBadgeCount = async (count: number): Promise<void> => {
    try {
      const Notifications = await loadNotifications();
      await Notifications.setBadgeCountAsync(count);
    } catch (error) {
      console.warn('[PushService] setBadgeCount failed:', error);
    }
  };

  const clearBadgeCount = async (): Promise<void> => {
    await setBadgeCount(0);
  };

  return {
    initialize,
    getToken,
    registerWithBackend,
    unregisterFromBackend,
    setBadgeCount,
    clearBadgeCount,
  };
}
