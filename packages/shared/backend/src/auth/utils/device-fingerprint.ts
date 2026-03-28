/**
 * Device Fingerprinting Utility
 *
 * Extracts device information from HTTP requests for session tracking,
 * security validation, and suspicious activity detection.
 */

import { hashSHA256 } from '../../utils/encryption';
import type {
  DeviceFingerprint,
  DevicePlatform,
  DeviceType,
  FingerprintComparison,
} from '../types/auth.types';

/**
 * Generic HTTP request interface for device fingerprinting.
 * Compatible with Express, NestJS, Fastify, and other frameworks.
 */
export interface FingerprintRequest {
  headers: Record<string, string | string[] | undefined>;
  ip?: string;
  socket?: { remoteAddress?: string };
}

/**
 * Extract a single header value as a string.
 * If the header is an array, returns the first element.
 */
function getHeaderValue(
  headers: Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  const value = headers[key];
  if (Array.isArray(value)) return value[0];
  return value;
}

/**
 * Mobile app platform headers
 */
const PLATFORM_HEADERS = {
  platform: 'x-device-platform',
  appVersion: 'x-app-version',
  deviceModel: 'x-device-model',
  osVersion: 'x-os-version',
  screenResolution: 'x-screen-resolution',
  timezone: 'x-timezone',
} as const;

/**
 * Known bot/crawler user agent patterns
 */
const BOT_PATTERNS = [
  /bot/i,
  /crawler/i,
  /spider/i,
  /crawling/i,
  /headless/i,
  /phantom/i,
  /selenium/i,
  /webdriver/i,
];

/**
 * Browser detection patterns
 */
const BROWSER_PATTERNS: Array<{ name: string; pattern: RegExp }> = [
  { name: 'Edge', pattern: /Edg(?:e|A|iOS)?\/(\d+(?:\.\d+)*)/ },
  { name: 'Chrome', pattern: /Chrome\/(\d+(?:\.\d+)*)/ },
  { name: 'Firefox', pattern: /Firefox\/(\d+(?:\.\d+)*)/ },
  { name: 'Safari', pattern: /Version\/(\d+(?:\.\d+)*).*Safari/ },
  { name: 'Opera', pattern: /OPR\/(\d+(?:\.\d+)*)/ },
  { name: 'IE', pattern: /MSIE\s(\d+(?:\.\d+)*)|Trident.*rv:(\d+(?:\.\d+)*)/ },
];

/**
 * OS detection patterns
 */
const OS_PATTERNS: Array<{ name: string; pattern: RegExp; versionPattern?: RegExp }> = [
  { name: 'iOS', pattern: /iPhone|iPad|iPod/, versionPattern: /OS (\d+[._]\d+)/ },
  { name: 'Android', pattern: /Android/, versionPattern: /Android (\d+(?:\.\d+)*)/ },
  { name: 'Windows', pattern: /Windows/, versionPattern: /Windows NT (\d+(?:\.\d+)*)/ },
  { name: 'macOS', pattern: /Mac OS X/, versionPattern: /Mac OS X (\d+[._]\d+)/ },
  { name: 'Linux', pattern: /Linux/ },
  { name: 'ChromeOS', pattern: /CrOS/ },
];

/**
 * Get client IP address from request
 * Handles various proxy headers with priority order
 */
export function getClientIP(req: FingerprintRequest): string {
  // Priority order for IP detection
  const headers = [
    'cf-connecting-ip', // Cloudflare
    'x-real-ip', // Nginx
    'x-forwarded-for', // Standard proxy header
    'x-client-ip', // Apache
    'true-client-ip', // Akamai
  ];

  for (const header of headers) {
    const value = req.headers[header];
    if (value) {
      // x-forwarded-for can contain multiple IPs, take the first one
      const ip = Array.isArray(value) ? value[0] : value.split(',')[0];
      if (ip) {
        return ip.trim();
      }
    }
  }

  // Fallback to socket address
  const socketAddress = req.socket?.remoteAddress || req.ip || '0.0.0.0';

  // Handle IPv6-mapped IPv4 addresses
  if (socketAddress.startsWith('::ffff:')) {
    return socketAddress.slice(7);
  }

  return socketAddress;
}

/**
 * Detect platform from user agent and headers
 */
function detectPlatform(userAgent: string, req: FingerprintRequest): DevicePlatform {
  // Check custom header first (for mobile apps)
  const platformHeader = getHeaderValue(req.headers, PLATFORM_HEADERS.platform);
  if (platformHeader) {
    const normalized = platformHeader.toLowerCase();
    if (['web', 'ios', 'android', 'desktop'].includes(normalized)) {
      return normalized as DevicePlatform;
    }
  }

  // Detect from user agent
  if (/iPhone|iPad|iPod/i.test(userAgent)) return 'ios';
  if (/Android/i.test(userAgent)) return 'android';
  if (/Electron|electron/i.test(userAgent)) return 'desktop';
  if (/Windows|Mac|Linux/i.test(userAgent)) return 'web';

  return 'unknown';
}

/**
 * Detect device type from user agent
 */
function detectDeviceType(userAgent: string): DeviceType {
  if (/Mobile|iPhone|iPod|Android.*Mobile|webOS|BlackBerry|Opera Mini/i.test(userAgent)) {
    return 'mobile';
  }
  if (/iPad|Android(?!.*Mobile)|Tablet/i.test(userAgent)) {
    return 'tablet';
  }
  if (/Windows|Macintosh|Linux/i.test(userAgent)) {
    return 'desktop';
  }
  return 'unknown';
}

/**
 * Parse browser name and version from user agent
 */
function parseBrowser(userAgent: string): { browser: string; browserVersion: string } | null {
  for (const { name, pattern } of BROWSER_PATTERNS) {
    const match = userAgent.match(pattern);
    if (match) {
      const version = match[1] || match[2];
      if (version) {
        return {
          browser: name,
          browserVersion: version,
        };
      }
      return {
        browser: name,
        browserVersion: '',
      };
    }
  }
  return null;
}

/**
 * Parse OS name and version from user agent
 */
function parseOS(userAgent: string): { os: string; osVersion: string } | null {
  for (const { name, pattern, versionPattern } of OS_PATTERNS) {
    if (pattern.test(userAgent)) {
      let osVersion = '';
      if (versionPattern) {
        const versionMatch = userAgent.match(versionPattern);
        if (versionMatch?.[1]) {
          osVersion = versionMatch[1].replace(/_/g, '.');
        }
      }
      return { os: name, osVersion };
    }
  }
  return null;
}

/**
 * Check if user agent appears to be a bot/crawler
 */
export function isBot(userAgent: string): boolean {
  return BOT_PATTERNS.some((pattern) => pattern.test(userAgent));
}

/**
 * Extract device fingerprint from HTTP request
 *
 * @param req HTTP request object with headers, ip, and socket
 * @returns Device fingerprint with hash and metadata
 */
export function getDeviceFingerprint(req: FingerprintRequest): DeviceFingerprint {
  const userAgent = getHeaderValue(req.headers, 'user-agent') || '';
  const ip = getClientIP(req);
  const platform = detectPlatform(userAgent, req);
  const deviceType = detectDeviceType(userAgent);
  const browserInfo = parseBrowser(userAgent);
  const osInfo = parseOS(userAgent);

  // Get optional headers (from mobile apps or web clients)
  const screenResolution = getHeaderValue(req.headers, PLATFORM_HEADERS.screenResolution);
  const timezone = getHeaderValue(req.headers, PLATFORM_HEADERS.timezone);
  const acceptLanguage = getHeaderValue(req.headers, 'accept-language');
  const language = acceptLanguage?.split(',')[0]?.trim();

  // Build fingerprint components for hashing
  // Using stable components that don't change frequently
  const fingerprintComponents = [
    userAgent,
    platform,
    browserInfo?.browser || '',
    osInfo?.os || '',
    screenResolution || '',
    timezone || '',
    language || '',
  ].join('|');

  const hash = hashSHA256(fingerprintComponents);

  // Build the fingerprint object, only including defined optional properties
  const fingerprint: DeviceFingerprint = {
    hash,
    ip,
    userAgent,
    platform,
    deviceType,
  };

  if (browserInfo) {
    fingerprint.browser = browserInfo.browser;
    if (browserInfo.browserVersion) {
      fingerprint.browserVersion = browserInfo.browserVersion;
    }
  }

  if (osInfo) {
    fingerprint.os = osInfo.os;
    if (osInfo.osVersion) {
      fingerprint.osVersion = osInfo.osVersion;
    }
  }

  if (screenResolution) {
    fingerprint.screenResolution = screenResolution;
  }

  if (language) {
    fingerprint.language = language;
  }

  if (timezone) {
    fingerprint.timezone = timezone;
  }

  return fingerprint;
}

/**
 * Compare two device fingerprints
 *
 * @param stored Previously stored fingerprint
 * @param current Current request fingerprint
 * @param strictMode If true, requires exact hash match. If false, allows minor differences.
 * @returns Comparison result with match status and list of changed fields
 */
export function compareFingerprints(
  stored: DeviceFingerprint,
  current: DeviceFingerprint,
  strictMode: boolean = false,
): FingerprintComparison {
  const changes: string[] = [];

  // Always compare hash in strict mode
  if (strictMode) {
    if (stored.hash !== current.hash) {
      return { match: false, changes: ['hash'] };
    }
    return { match: true, changes: [] };
  }

  // Non-strict mode: compare individual components
  // Critical changes (likely different device)
  if (stored.platform !== current.platform) changes.push('platform');
  if (stored.os !== current.os) changes.push('os');
  if (stored.deviceType !== current.deviceType) changes.push('deviceType');
  if (stored.browser !== current.browser) changes.push('browser');

  // Minor changes (could be updates or normal variation)
  if (stored.browserVersion !== current.browserVersion) changes.push('browserVersion');
  if (stored.osVersion !== current.osVersion) changes.push('osVersion');
  if (stored.screenResolution !== current.screenResolution) changes.push('screenResolution');
  if (stored.timezone !== current.timezone) changes.push('timezone');
  if (stored.language !== current.language) changes.push('language');

  // IP change is notable but expected (mobile networks, VPNs)
  if (stored.ip !== current.ip) changes.push('ip');

  // Determine if it's the same device
  // Critical fields that shouldn't change for the same device
  const criticalChanges = ['platform', 'os', 'deviceType', 'browser'];
  const hasCriticalChange = changes.some((change) => criticalChanges.includes(change));

  return {
    match: !hasCriticalChange,
    changes,
  };
}

/**
 * Generate a unique device identifier from fingerprint
 * Can be used as a stable device ID across sessions
 */
export function generateDeviceId(fingerprint: DeviceFingerprint): string {
  // Use stable components only (not IP or versions that change)
  const stableComponents = [
    fingerprint.platform,
    fingerprint.browser || '',
    fingerprint.os || '',
    fingerprint.screenResolution || '',
    fingerprint.timezone || '',
  ].join('|');

  return hashSHA256(stableComponents);
}

/**
 * Sanitize user agent string for safe storage
 * Removes potential injection characters while preserving useful info
 */
export function sanitizeUserAgent(userAgent: string): string {
  return userAgent
    .slice(0, 500) // Limit length
    .replace(/[<>]/g, '') // Remove potential XSS chars
    .trim();
}

/**
 * Check if fingerprint indicates suspicious characteristics
 */
export function isSuspiciousFingerprint(fingerprint: DeviceFingerprint): {
  suspicious: boolean;
  reasons: string[];
} {
  const reasons: string[] = [];

  // Check for bot patterns
  if (isBot(fingerprint.userAgent)) {
    reasons.push('bot_detected');
  }

  // Empty or missing user agent
  if (!fingerprint.userAgent || fingerprint.userAgent.length < 10) {
    reasons.push('missing_user_agent');
  }

  // Unknown platform and device type
  if (fingerprint.platform === 'unknown' && fingerprint.deviceType === 'unknown') {
    reasons.push('unknown_device');
  }

  // Mismatched platform signals (e.g., iOS user agent but Android header)
  // This is handled in the platform detection, but we can add more checks here

  return {
    suspicious: reasons.length > 0,
    reasons,
  };
}
