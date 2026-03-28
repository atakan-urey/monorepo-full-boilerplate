'use client';

import NextLink from 'next/link';
import type { ComponentProps } from 'react';

/**
 * Link component for internal navigation.
 *
 * Wraps Next.js Link. When using [locale] routing, pass the full path
 * including locale prefix (e.g., `/${locale}/dashboard`).
 *
 * @example
 * ```tsx
 * <Link href={`/${locale}/dashboard`}>Dashboard</Link>
 * ```
 */
export function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink {...props} />;
}
