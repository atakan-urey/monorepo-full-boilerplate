'use client';

import { useState, useCallback } from 'react';

import { cookies } from '../utils/storage';

/**
 * Hook for storing/retrieving JSON objects in cookies.
 * SSR-safe: returns fallback on server. Cookie is read on first client render.
 *
 * @param key - Cookie name
 * @param fallback - Default value when cookie is missing or invalid
 * @returns Tuple of [value, updater]
 */
export function useObjectCookie<T>(key: string, fallback: T): [T, (val: T) => void] {
  const [value, setValue] = useState<T>(() => {
    const raw = cookies.get(key);
    if (raw) {
      try {
        return JSON.parse(raw) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  });

  const update = useCallback(
    (newVal: T) => {
      setValue(newVal);
      cookies.set(key, JSON.stringify(newVal), 365);
    },
    [key],
  );

  return [value, update];
}
