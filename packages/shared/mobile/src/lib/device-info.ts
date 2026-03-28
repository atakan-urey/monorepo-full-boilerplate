import { Platform } from 'react-native';
import { secureStorage, STORAGE_KEYS } from '../storage';

/**
 * Device information collected for session tracking, analytics, etc.
 */
export interface MobileDeviceInfo {
  deviceId: string;
  installationId: string;
  platform: 'ios' | 'android';
  deviceModel: string;
  manufacturer: string;
  osVersion: string;
  appVersion: string;
  bundleId: string;
}

// Dynamic import types for optional peer deps
type ExpoDeviceModule = {
  brand: string | null;
  modelName: string | null;
  manufacturer: string | null;
  osVersion: string | null;
};

type ExpoApplicationModule = {
  androidId: string | null;
  nativeApplicationVersion: string | null;
  applicationId: string | null;
  getIosIdForVendorAsync?: () => Promise<string | null>;
};

function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Get or create a persistent installation ID.
 * Stored in SecureStore; changes on reinstall.
 */
export async function getInstallationId(): Promise<string> {
  try {
    const existing = await secureStorage.get<string>(STORAGE_KEYS.DEVICE_ID);
    if (existing) return existing;
  } catch {
    // SecureStore not available, generate ephemeral
  }

  const id = generateUUID();

  try {
    await secureStorage.set(STORAGE_KEYS.DEVICE_ID, id);
  } catch {
    // Persist failed; return ephemeral id anyway
  }

  return id;
}

/**
 * Collect device information for analytics, session tracking, etc.
 * Uses expo-device and expo-application via dynamic imports (optional peer deps).
 * Falls back gracefully when dependencies are not installed.
 */
export async function getDeviceInfo(): Promise<MobileDeviceInfo> {
  let device: ExpoDeviceModule | null = null;
  let application: ExpoApplicationModule | null = null;

  try {
    device = (await import('expo-device')) as unknown as ExpoDeviceModule;
  } catch {
    // expo-device not installed
  }

  try {
    application = (await import('expo-application')) as unknown as ExpoApplicationModule;
  } catch {
    // expo-application not installed
  }

  const platform = Platform.OS === 'ios' ? 'ios' : 'android';
  const installationId = await getInstallationId();

  // Resolve device ID
  let deviceId = '';
  if (platform === 'android' && application?.androidId) {
    deviceId = application.androidId;
  } else if (platform === 'ios' && application?.getIosIdForVendorAsync) {
    try {
      deviceId = (await application.getIosIdForVendorAsync()) ?? '';
    } catch {
      // fallback below
    }
  }
  if (!deviceId) {
    deviceId = installationId;
  }

  const brand = device?.brand ?? 'Unknown';
  const modelName = device?.modelName ?? 'Unknown';
  const osVersion = device?.osVersion ?? Platform.Version?.toString() ?? 'Unknown';
  const manufacturer = device?.manufacturer ?? brand;
  const appVersion = application?.nativeApplicationVersion ?? '0.0.0';
  const bundleId = application?.applicationId ?? 'unknown';

  return {
    deviceId,
    installationId,
    platform,
    deviceModel: `${brand} ${modelName} (${osVersion})`,
    manufacturer,
    osVersion,
    appVersion,
    bundleId,
  };
}
