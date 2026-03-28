import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  createPushNotificationService,
  type PushNotificationConfig,
  type PushNotificationService,
} from './push-service';

// Dynamic import type for expo-notifications listener API
type NotificationSubscription = { remove: () => void };

type NotificationsListenerModule = {
  addNotificationReceivedListener: (
    listener: (notification: unknown) => void,
  ) => NotificationSubscription;
  addNotificationResponseReceivedListener: (
    listener: (response: unknown) => void,
  ) => NotificationSubscription;
};

export interface UsePushNotificationsOptions {
  /** Called when a notification is received while app is foregrounded */
  onNotificationReceived?: (notification: unknown) => void;
  /** Called when user interacts with a notification */
  onNotificationResponse?: (response: unknown) => void;
  /** Auto-register with backend on mount when userId is provided. Default: false */
  autoRegister?: boolean;
  /** User ID for backend registration */
  userId?: string;
  /** Push notification service configuration */
  config?: PushNotificationConfig;
}

export interface UsePushNotificationsResult {
  /** Current Expo push token, null if not yet obtained */
  token: string | null;
  /** Whether push notifications are enabled (permission granted) */
  isEnabled: boolean;
  /** Request notification permission and initialize */
  requestPermission: () => Promise<boolean>;
  /** Register push token with backend */
  register: () => Promise<void>;
  /** Unregister push token from backend */
  unregister: () => Promise<void>;
}

export function usePushNotifications(
  options: UsePushNotificationsOptions = {},
): UsePushNotificationsResult {
  const {
    onNotificationReceived,
    onNotificationResponse,
    autoRegister = false,
    userId,
    config,
  } = options;

  const [token, setToken] = useState<string | null>(null);
  const [isEnabled, setIsEnabled] = useState(false);

  // Use refs for callbacks to avoid re-subscribing on every render
  const onReceivedRef = useRef(onNotificationReceived);
  onReceivedRef.current = onNotificationReceived;

  const onResponseRef = useRef(onNotificationResponse);
  onResponseRef.current = onNotificationResponse;

  // Config is typically stable (passed once), but included for correctness
  const configRef = useRef(config);
  configRef.current = config;

  const service = useMemo<PushNotificationService>(
    () => createPushNotificationService(configRef.current),
    [],
  );

  // Set up notification listeners on mount
  useEffect(() => {
    let receivedSub: NotificationSubscription | undefined;
    let responseSub: NotificationSubscription | undefined;
    let mounted = true;

    async function setupListeners(): Promise<void> {
      try {
        const Notifications = (await import('expo-notifications')) as NotificationsListenerModule;

        if (!mounted) return;

        receivedSub = Notifications.addNotificationReceivedListener((notification) => {
          onReceivedRef.current?.(notification);
        });

        responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
          onResponseRef.current?.(response);
        });
      } catch {
        // expo-notifications not installed; listeners not set up
      }
    }

    void setupListeners();

    return () => {
      mounted = false;
      receivedSub?.remove();
      responseSub?.remove();
    };
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    const success = await service.initialize();
    setIsEnabled(success);

    if (success) {
      const pushToken = await service.getToken();
      setToken(pushToken);
    }

    return success;
  }, [service]);

  const register = useCallback(async (): Promise<void> => {
    if (!userId) {
      console.warn('[usePushNotifications] Cannot register without userId');
      return;
    }

    // Ensure initialized
    if (!isEnabled) {
      const success = await requestPermission();
      if (!success) return;
    }

    await service.registerWithBackend(userId);
  }, [userId, isEnabled, requestPermission, service]);

  const unregister = useCallback(async (): Promise<void> => {
    await service.unregisterFromBackend();
    setToken(null);
  }, [service]);

  // Auto-register on mount if configured
  useEffect(() => {
    if (autoRegister && userId) {
      void register();
    }
  }, [autoRegister, userId, register]);

  return {
    token,
    isEnabled,
    requestPermission,
    register,
    unregister,
  };
}
