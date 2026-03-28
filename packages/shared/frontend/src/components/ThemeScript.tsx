import React from 'react';

import type { ThemeMode } from '@boilerplate/types';

export interface ThemeScriptProps {
  /** Cookie name that stores the theme mode or settings JSON */
  cookieName?: string;
  /** Default mode when cookie is not set */
  defaultMode?: ThemeMode;
  /** Key inside the settings JSON that holds the mode (e.g. 'mode'). If null, cookie value IS the mode string. */
  modeKey?: string | null;
}

/**
 * Inline script that applies the correct theme class to `<html>` BEFORE React hydrates.
 * This prevents Flash of Wrong Theme (FOWT) on SSR pages.
 *
 * Place this in the `<head>` of your root layout (e.g. Next.js `app/layout.tsx`).
 *
 * How it works:
 * 1. Reads the theme cookie synchronously
 * 2. If mode is 'system', checks `prefers-color-scheme` media query
 * 3. Applies 'light' or 'dark' class to `<html>` element
 */
export function ThemeScript({
  cookieName = 'app-settings',
  defaultMode = 'system',
  modeKey = 'mode',
}: ThemeScriptProps): React.JSX.Element {
  const script = `
(function() {
  try {
    var cookieName = ${JSON.stringify(cookieName)};
    var defaultMode = ${JSON.stringify(defaultMode)};
    var modeKey = ${JSON.stringify(modeKey)};

    // Read cookie value
    var match = document.cookie.match(new RegExp('(?:^|; )' + cookieName + '=([^;]*)'));
    var raw = match ? decodeURIComponent(match[1]) : null;

    var mode = defaultMode;
    if (raw) {
      if (modeKey) {
        try { mode = JSON.parse(raw)[modeKey] || defaultMode; } catch(e) { mode = defaultMode; }
      } else {
        try { mode = JSON.parse(raw) || defaultMode; } catch(e) { mode = raw || defaultMode; }
      }
    }

    // Resolve 'system' to actual preference
    var resolved = mode;
    if (mode === 'system') {
      resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    // Apply class to html element
    var root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(resolved);
  } catch(e) {}
})();`;

  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
