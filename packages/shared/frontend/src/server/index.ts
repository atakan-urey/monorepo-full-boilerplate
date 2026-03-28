/**
 * Server Helpers — Framework-agnostic cookie parsing for SSR
 *
 * These functions accept raw cookie strings (NOT framework-specific objects).
 * Each template wraps these with their framework's cookie API:
 *
 * Next.js:
 *   const cookieStore = await cookies();
 *   const mode = resolveServerMode(cookieStore.toString(), 'app-settings');
 *
 * Express:
 *   const mode = resolveServerMode(req.headers['cookie'] ?? null, 'app-settings');
 */

import type { ThemeMode, ResolvedTheme, AppSettings } from '@boilerplate/types';

/**
 * Parse AppSettings JSON from a raw cookie string.
 * Returns null if cookie not found or invalid JSON.
 */
export function parseSettingsFromCookie(
  cookieString: string | null,
  cookieName: string,
): AppSettings | null {
  if (!cookieString) return null;

  const match = cookieString.match(new RegExp(`(?:^|; )${escapeRegex(cookieName)}=([^;]*)`));
  if (!match?.[1]) return null;

  try {
    return JSON.parse(decodeURIComponent(match[1])) as AppSettings;
  } catch {
    return null;
  }
}

/**
 * Parse the theme mode from cookie. Falls back to 'system' if not found.
 */
export function parseModeFromCookie(
  cookieString: string | null,
  cookieName: string,
  defaultMode: ThemeMode = 'system',
): ThemeMode {
  const settings = parseSettingsFromCookie(cookieString, cookieName);
  return settings?.mode || defaultMode;
}

/**
 * Resolve the server-side theme mode (light or dark).
 * If mode is 'system', reads the 'colorPref' cookie set by the client's OS preference.
 */
export function resolveServerMode(
  cookieString: string | null,
  cookieName: string,
  defaultMode: ThemeMode = 'system',
): ResolvedTheme {
  const mode = parseModeFromCookie(cookieString, cookieName, defaultMode);

  if (mode === 'system') {
    // Read the OS color preference cookie (set by useLayoutInit on client)
    const colorPref = parseSingleCookie(cookieString, 'colorPref');
    return (colorPref === 'dark' ? 'dark' : 'light') as ResolvedTheme;
  }

  return mode as ResolvedTheme;
}

/**
 * Parse a single string-value cookie from a raw cookie string.
 */
function parseSingleCookie(cookieString: string | null, name: string): string | null {
  if (!cookieString) return null;

  const match = cookieString.match(new RegExp(`(?:^|; )${escapeRegex(name)}=([^;]*)`));
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
