/**
 * Device Fingerprint Tests
 */

import {
  getDeviceFingerprint,
  compareFingerprints,
  getClientIP,
  generateDeviceId,
  sanitizeUserAgent,
  isBot,
  isSuspiciousFingerprint,
} from '../utils/device-fingerprint';
import type { DeviceFingerprint } from '../types/auth.types';
import type { FingerprintRequest } from '../utils/device-fingerprint';

// Mock request factory
function createMockRequest(overrides: Partial<FingerprintRequest> = {}): FingerprintRequest {
  return {
    headers: {
      'user-agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'accept-language': 'en-US,en;q=0.9',
      ...overrides.headers,
    },
    ip: '192.168.1.1',
    socket: { remoteAddress: '192.168.1.1' },
    ...overrides,
  };
}

describe('Device Fingerprint Utils', () => {
  describe('getDeviceFingerprint', () => {
    it('should extract fingerprint from request', () => {
      const req = createMockRequest();
      const fingerprint = getDeviceFingerprint(req);

      expect(fingerprint.hash).toBeDefined();
      expect(fingerprint.ip).toBe('192.168.1.1');
      expect(fingerprint.userAgent).toContain('Mozilla');
      expect(fingerprint.platform).toBe('web');
    });

    it('should detect Chrome browser', () => {
      const req = createMockRequest({
        headers: {
          'user-agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
      });

      const fingerprint = getDeviceFingerprint(req);
      expect(fingerprint.browser).toBe('Chrome');
    });

    it('should detect Firefox browser', () => {
      const req = createMockRequest({
        headers: {
          'user-agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:120.0) Gecko/20100101 Firefox/120.0',
        },
      });

      const fingerprint = getDeviceFingerprint(req);
      expect(fingerprint.browser).toBe('Firefox');
    });

    it('should detect Safari browser', () => {
      const req = createMockRequest({
        headers: {
          'user-agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
        },
      });

      const fingerprint = getDeviceFingerprint(req);
      expect(fingerprint.browser).toBe('Safari');
    });

    it('should detect iOS platform', () => {
      const req = createMockRequest({
        headers: {
          'user-agent':
            'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
        },
      });

      const fingerprint = getDeviceFingerprint(req);
      expect(fingerprint.platform).toBe('ios');
      expect(fingerprint.deviceType).toBe('mobile');
    });

    it('should detect Android platform', () => {
      const req = createMockRequest({
        headers: {
          'user-agent':
            'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
        },
      });

      const fingerprint = getDeviceFingerprint(req);
      expect(fingerprint.platform).toBe('android');
      expect(fingerprint.deviceType).toBe('mobile');
    });

    it('should detect iPad as mobile device', () => {
      const req = createMockRequest({
        headers: {
          'user-agent':
            'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
        },
      });

      const fingerprint = getDeviceFingerprint(req);
      // iPad with "Mobile" in UA is detected as mobile
      expect(fingerprint.deviceType).toBe('mobile');
    });

    it('should detect Windows OS', () => {
      const req = createMockRequest({
        headers: {
          'user-agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
      });

      const fingerprint = getDeviceFingerprint(req);
      expect(fingerprint.os).toBe('Windows');
    });

    it('should detect macOS', () => {
      const req = createMockRequest({
        headers: {
          'user-agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
      });

      const fingerprint = getDeviceFingerprint(req);
      expect(fingerprint.os).toBe('macOS');
    });

    it('should detect Linux OS', () => {
      const req = createMockRequest({
        headers: {
          'user-agent':
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
      });

      const fingerprint = getDeviceFingerprint(req);
      expect(fingerprint.os).toBe('Linux');
    });

    it('should extract language from accept-language header', () => {
      const req = createMockRequest({
        headers: {
          'user-agent': 'Mozilla/5.0 Chrome/120.0.0.0',
          'accept-language': 'tr-TR,tr;q=0.9,en-US;q=0.8',
        },
      });

      const fingerprint = getDeviceFingerprint(req);
      expect(fingerprint.language).toBe('tr-TR');
    });

    it('should handle missing user-agent', () => {
      const req = createMockRequest({
        headers: {},
      });

      const fingerprint = getDeviceFingerprint(req);
      expect(fingerprint.userAgent).toBe('');
      expect(fingerprint.platform).toBe('unknown');
    });

    it('should generate consistent hash for same inputs', () => {
      const req1 = createMockRequest();
      const req2 = createMockRequest();

      const fp1 = getDeviceFingerprint(req1);
      const fp2 = getDeviceFingerprint(req2);

      expect(fp1.hash).toBe(fp2.hash);
    });

    it('should generate different hash for different user agents', () => {
      const req1 = createMockRequest({
        headers: { 'user-agent': 'Chrome/120' },
      });
      const req2 = createMockRequest({
        headers: { 'user-agent': 'Firefox/120' },
      });

      const fp1 = getDeviceFingerprint(req1);
      const fp2 = getDeviceFingerprint(req2);

      expect(fp1.hash).not.toBe(fp2.hash);
    });
  });

  describe('compareFingerprints', () => {
    const baseFingerprint: DeviceFingerprint = {
      hash: 'hash123',
      ip: '192.168.1.1',
      userAgent: 'Mozilla/5.0 Chrome/120',
      platform: 'web',
      browser: 'Chrome',
      browserVersion: '120',
      os: 'Windows',
      osVersion: '10',
      deviceType: 'desktop',
      language: 'en-US',
    };

    it('should return match true for identical fingerprints', () => {
      const result = compareFingerprints(baseFingerprint, { ...baseFingerprint });

      expect(result.match).toBe(true);
      expect(result.changes).toHaveLength(0);
    });

    it('should detect IP change in normal mode', () => {
      const current = { ...baseFingerprint, ip: '10.0.0.1' };
      const result = compareFingerprints(baseFingerprint, current, false);

      expect(result.match).toBe(true); // IP change is allowed in normal mode
      expect(result.changes).toContain('ip');
    });

    it('should compare hashes in strict mode', () => {
      const current = { ...baseFingerprint, hash: 'different-hash' };
      const result = compareFingerprints(baseFingerprint, current, true);

      expect(result.match).toBe(false);
      expect(result.changes).toContain('hash');
    });

    it('should detect browser change', () => {
      const current = { ...baseFingerprint, browser: 'Firefox' };
      const result = compareFingerprints(baseFingerprint, current);

      expect(result.match).toBe(false);
      expect(result.changes).toContain('browser');
    });

    it('should detect OS change', () => {
      const current = { ...baseFingerprint, os: 'macOS' };
      const result = compareFingerprints(baseFingerprint, current);

      expect(result.match).toBe(false);
      expect(result.changes).toContain('os');
    });

    it('should detect platform change', () => {
      const current = { ...baseFingerprint, platform: 'ios' as const };
      const result = compareFingerprints(baseFingerprint, current);

      expect(result.match).toBe(false);
      expect(result.changes).toContain('platform');
    });

    it('should detect device type change', () => {
      const current = { ...baseFingerprint, deviceType: 'mobile' as const };
      const result = compareFingerprints(baseFingerprint, current);

      expect(result.match).toBe(false);
      expect(result.changes).toContain('deviceType');
    });

    it('should allow minor browser version change', () => {
      const current = { ...baseFingerprint, browserVersion: '121' };
      const result = compareFingerprints(baseFingerprint, current);

      expect(result.match).toBe(true);
      expect(result.changes).toContain('browserVersion');
    });

    it('should detect multiple changes in non-strict mode', () => {
      const current = {
        ...baseFingerprint,
        ip: '10.0.0.1',
        browser: 'Firefox',
        os: 'Linux',
      };
      const result = compareFingerprints(baseFingerprint, current, false);

      // In non-strict mode, critical changes are detected
      expect(result.match).toBe(false);
      expect(result.changes).toContain('browser');
      expect(result.changes).toContain('os');
    });
  });

  describe('getClientIP', () => {
    it('should extract IP from x-forwarded-for header', () => {
      const req = createMockRequest({
        headers: { 'x-forwarded-for': '203.0.113.195, 70.41.3.18, 150.172.238.178' },
      });

      const ip = getClientIP(req);
      expect(ip).toBe('203.0.113.195');
    });

    it('should extract IP from x-real-ip header', () => {
      const req = createMockRequest({
        headers: { 'x-real-ip': '203.0.113.195' },
      });

      const ip = getClientIP(req);
      expect(ip).toBe('203.0.113.195');
    });

    it('should extract IP from cf-connecting-ip header (Cloudflare)', () => {
      const req = createMockRequest({
        headers: { 'cf-connecting-ip': '203.0.113.195' },
      });

      const ip = getClientIP(req);
      expect(ip).toBe('203.0.113.195');
    });

    it('should fallback to req.ip', () => {
      const req: FingerprintRequest = {
        headers: {},
        ip: '192.168.1.100',
        socket: {},
      };

      const ip = getClientIP(req);
      expect(ip).toBe('192.168.1.100');
    });

    it('should fallback to socket.remoteAddress', () => {
      const req: FingerprintRequest = {
        headers: {},
        socket: { remoteAddress: '192.168.1.200' },
      };

      const ip = getClientIP(req);
      expect(ip).toBe('192.168.1.200');
    });

    it('should return fallback IP for missing IP', () => {
      const req: FingerprintRequest = {
        headers: {},
        socket: {},
      };

      const ip = getClientIP(req);
      // Implementation returns '0.0.0.0' as fallback
      expect(ip).toBe('0.0.0.0');
    });

    it('should handle IPv6 addresses', () => {
      const req = createMockRequest({
        headers: { 'x-forwarded-for': '2001:db8::1' },
      });

      const ip = getClientIP(req);
      expect(ip).toBe('2001:db8::1');
    });
  });

  describe('generateDeviceId', () => {
    it('should generate a device ID from fingerprint', () => {
      const fingerprint: DeviceFingerprint = {
        hash: 'hash123',
        ip: '192.168.1.1',
        userAgent: 'Mozilla/5.0 Chrome/120',
        platform: 'web',
        browser: 'Chrome',
        os: 'Windows',
      };

      const id = generateDeviceId(fingerprint);

      expect(id).toBeDefined();
      expect(typeof id).toBe('string');
    });

    it('should generate consistent ID for same fingerprint', () => {
      const fingerprint: DeviceFingerprint = {
        hash: 'hash123',
        ip: '192.168.1.1',
        userAgent: 'Mozilla/5.0 Chrome/120',
        platform: 'web',
        browser: 'Chrome',
        os: 'Windows',
      };

      const id1 = generateDeviceId(fingerprint);
      const id2 = generateDeviceId(fingerprint);

      expect(id1).toBe(id2);
    });

    it('should generate different ID for different fingerprint', () => {
      const fingerprint1: DeviceFingerprint = {
        hash: 'hash1',
        ip: '192.168.1.1',
        userAgent: 'Chrome',
        platform: 'web',
        browser: 'Chrome',
        os: 'Windows',
      };
      const fingerprint2: DeviceFingerprint = {
        hash: 'hash2',
        ip: '192.168.1.1',
        userAgent: 'Firefox',
        platform: 'web',
        browser: 'Firefox',
        os: 'Linux',
      };

      const id1 = generateDeviceId(fingerprint1);
      const id2 = generateDeviceId(fingerprint2);

      expect(id1).not.toBe(id2);
    });
  });

  describe('sanitizeUserAgent', () => {
    it('should trim whitespace', () => {
      const result = sanitizeUserAgent('  Mozilla/5.0  ');
      expect(result).toBe('Mozilla/5.0');
    });

    it('should limit length', () => {
      const longUA = 'A'.repeat(1000);
      const result = sanitizeUserAgent(longUA);
      expect(result.length).toBeLessThanOrEqual(500);
    });

    it('should handle empty string', () => {
      const result = sanitizeUserAgent('');
      expect(result).toBe('');
    });

    it('should remove potential XSS characters', () => {
      const result = sanitizeUserAgent('Mozilla/5.0 <script>alert(1)</script>');
      expect(result).not.toContain('<');
      expect(result).not.toContain('>');
    });
  });

  describe('isBot', () => {
    it('should detect Googlebot', () => {
      expect(isBot('Googlebot/2.1 (+http://www.google.com/bot.html)')).toBe(true);
    });

    it('should detect Bingbot', () => {
      expect(isBot('Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)')).toBe(
        true,
      );
    });

    it('should detect generic crawlers', () => {
      expect(isBot('Mozilla/5.0 (compatible; SomeSpider/1.0)')).toBe(true);
      expect(isBot('Mozilla/5.0 (compatible; SomeCrawler/1.0)')).toBe(true);
    });

    it('should detect headless browsers', () => {
      expect(isBot('HeadlessChrome/120.0.0.0')).toBe(true);
    });

    it('should detect selenium', () => {
      expect(isBot('Mozilla/5.0 Selenium/4.0')).toBe(true);
    });

    it('should not flag normal browsers', () => {
      expect(
        isBot(
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        ),
      ).toBe(false);
    });

    it('should handle empty user agent', () => {
      expect(isBot('')).toBe(false);
    });
  });

  describe('isSuspiciousFingerprint', () => {
    it('should flag missing user agent as suspicious', () => {
      const fingerprint: DeviceFingerprint = {
        hash: 'hash123',
        ip: '192.168.1.1',
        userAgent: '',
        platform: 'unknown',
      };

      const result = isSuspiciousFingerprint(fingerprint);
      expect(result.suspicious).toBe(true);
      expect(result.reasons).toContain('missing_user_agent');
    });

    it('should flag bot user agents as suspicious', () => {
      const fingerprint: DeviceFingerprint = {
        hash: 'hash123',
        ip: '192.168.1.1',
        userAgent: 'Googlebot/2.1',
        platform: 'unknown',
      };

      const result = isSuspiciousFingerprint(fingerprint);
      expect(result.suspicious).toBe(true);
      expect(result.reasons).toContain('bot_detected');
    });

    it('should flag unknown platform and device type as suspicious', () => {
      const fingerprint: DeviceFingerprint = {
        hash: 'hash123',
        ip: '192.168.1.1',
        userAgent: 'Mozilla/5.0 (Unknown)',
        platform: 'unknown',
        deviceType: 'unknown',
      };

      const result = isSuspiciousFingerprint(fingerprint);
      expect(result.suspicious).toBe(true);
      expect(result.reasons).toContain('unknown_device');
    });

    it('should not flag normal fingerprints', () => {
      const fingerprint: DeviceFingerprint = {
        hash: 'hash123',
        ip: '192.168.1.1',
        userAgent:
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        platform: 'web',
        browser: 'Chrome',
        os: 'Windows',
        deviceType: 'desktop',
      };

      const result = isSuspiciousFingerprint(fingerprint);
      expect(result.suspicious).toBe(false);
      expect(result.reasons).toHaveLength(0);
    });
  });
});
