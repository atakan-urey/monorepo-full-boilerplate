import { useState, useEffect, useCallback, useRef } from 'react';
import { Platform } from 'react-native';
import type { AxiosInstance } from 'axios';

// ============================================
// Types
// ============================================

export interface VersionInfo {
  currentVersion: string;
  latestVersion: string;
  isUpdateAvailable: boolean;
  isForceUpdate: boolean;
  releaseNotes?: string;
  storeUrl?: string;
}

export interface UseVersionCheckOptions {
  /** Backend endpoint for version check, e.g. '/app-version/check' */
  checkEndpoint: string;
  /** iOS App Store URL, e.g. 'https://apps.apple.com/app/myapp/id123' */
  iosStoreUrl?: string;
  /** Android Play Store URL, e.g. 'https://play.google.com/store/apps/details?id=com.myapp' */
  androidStoreUrl?: string;
  /** Check version on mount. Default: true */
  checkOnMount?: boolean;
  /** Axios instance for API calls */
  apiClient?: AxiosInstance;
}

export interface UseVersionCheckResult {
  /** Whether a version check is in progress */
  isChecking: boolean;
  /** Version information after a successful check */
  versionInfo: VersionInfo | null;
  /** Whether the update modal should be shown */
  showUpdateModal: boolean;
  /** Open the appropriate store URL for update */
  handleUpdate: () => void;
  /** Dismiss the update modal (only works for non-force updates) */
  handleSkip: () => void;
  /** Manually trigger a version check */
  checkVersion: () => Promise<void>;
}

// ============================================
// Dynamic import types
// ============================================

type ExpoApplicationModule = {
  nativeApplicationVersion: string | null;
};

type ExpoLinkingModule = {
  openURL: (url: string) => Promise<void>;
};

// ============================================
// Semver Comparison
// ============================================

/**
 * Compare two semver version strings.
 * Returns -1 if current < target, 0 if equal, 1 if current > target.
 */
function compareVersions(current: string, target: string): number {
  const c = current.split('.').map(Number);
  const t = target.split('.').map(Number);
  const maxLen = Math.max(c.length, t.length);

  for (let i = 0; i < maxLen; i++) {
    const cv = c[i] ?? 0;
    const tv = t[i] ?? 0;
    if (cv < tv) return -1;
    if (cv > tv) return 1;
  }

  return 0;
}

// ============================================
// Server Response
// ============================================

interface VersionCheckResponse {
  latestVersion: string;
  minimumVersion?: string;
  isForceUpdate?: boolean;
  releaseNotes?: string;
  storeUrl?: string;
}

// ============================================
// Hook
// ============================================

/**
 * Version check hook for React Native / Expo apps.
 *
 * Fetches the latest version from the backend and compares it with the
 * current native app version. Shows an update modal if an update is available.
 * Supports force updates that cannot be skipped.
 *
 * Uses dynamic imports for expo-application and expo-linking (optional peer deps).
 */
export function useVersionCheck(options: UseVersionCheckOptions): UseVersionCheckResult {
  const { checkEndpoint, iosStoreUrl, androidStoreUrl, checkOnMount = true, apiClient } = options;

  const [isChecking, setIsChecking] = useState(false);
  const [versionInfo, setVersionInfo] = useState<VersionInfo | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  // Refs to avoid stale closures
  const iosStoreUrlRef = useRef(iosStoreUrl);
  iosStoreUrlRef.current = iosStoreUrl;

  const androidStoreUrlRef = useRef(androidStoreUrl);
  androidStoreUrlRef.current = androidStoreUrl;

  const checkVersion = useCallback(async (): Promise<void> => {
    if (!apiClient) return;

    setIsChecking(true);

    try {
      // Get current version via dynamic import
      let currentVersion = '0.0.0';

      try {
        const ExpoApplication =
          (await import('expo-application')) as unknown as ExpoApplicationModule;
        currentVersion = ExpoApplication.nativeApplicationVersion ?? '0.0.0';
      } catch {
        // expo-application not available, use fallback
      }

      const platform = Platform.OS === 'ios' ? 'ios' : 'android';

      const response = await apiClient.get<VersionCheckResponse>(checkEndpoint, {
        params: { platform, currentVersion },
      });

      const data = response.data;
      if (!data) return;

      const latestVersion = data.latestVersion;
      const isUpdateAvailable = compareVersions(currentVersion, latestVersion) < 0;

      // Determine force update: either explicit flag or version below minimum
      let isForceUpdate = data.isForceUpdate ?? false;
      if (!isForceUpdate && data.minimumVersion) {
        isForceUpdate = compareVersions(currentVersion, data.minimumVersion) < 0;
      }

      const info: VersionInfo = {
        currentVersion,
        latestVersion,
        isUpdateAvailable,
        isForceUpdate: isUpdateAvailable && isForceUpdate,
        ...(data.releaseNotes !== undefined && { releaseNotes: data.releaseNotes }),
        ...(data.storeUrl !== undefined && { storeUrl: data.storeUrl }),
      };

      setVersionInfo(info);

      if (isUpdateAvailable) {
        setShowUpdateModal(true);
      }
    } catch {
      // Version check failed silently - not critical
    } finally {
      setIsChecking(false);
    }
  }, [checkEndpoint, apiClient]);

  const handleUpdate = useCallback((): void => {
    const storeUrl =
      versionInfo?.storeUrl ??
      (Platform.OS === 'ios' ? iosStoreUrlRef.current : androidStoreUrlRef.current);

    if (!storeUrl) return;

    // Open store URL via dynamic import
    (async () => {
      try {
        const Linking = (await import('expo-linking')) as unknown as ExpoLinkingModule;
        await Linking.openURL(storeUrl);
      } catch {
        // Failed to open URL
      }
    })();
  }, [versionInfo?.storeUrl]);

  const handleSkip = useCallback((): void => {
    // Only allow skip for non-force updates
    if (versionInfo?.isForceUpdate) return;
    setShowUpdateModal(false);
  }, [versionInfo?.isForceUpdate]);

  // Check on mount if enabled
  useEffect(() => {
    if (checkOnMount) {
      void checkVersion();
    }
  }, [checkOnMount, checkVersion]);

  return {
    isChecking,
    versionInfo,
    showUpdateModal,
    handleUpdate,
    handleSkip,
    checkVersion,
  };
}
