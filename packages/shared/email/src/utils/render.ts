/**
 * Email Render Utilities
 *
 * Helper functions for rendering React Email templates to HTML
 */

import { render } from '@react-email/render';
import type { ReactElement } from 'react';

/**
 * Render a React Email component to HTML
 *
 * @param component - React Email component to render
 * @returns HTML string
 */
export async function renderEmail(component: ReactElement): Promise<string> {
  return render(component);
}

/**
 * Render a React Email component to plain text
 *
 * @param component - React Email component to render
 * @returns Plain text string
 */
export async function renderEmailText(component: ReactElement): Promise<string> {
  return render(component, { plainText: true });
}

/**
 * Render both HTML and plain text versions
 *
 * @param component - React Email component to render
 * @returns Object with html and text properties
 */
export async function renderEmailBoth(
  component: ReactElement,
): Promise<{ html: string; text: string }> {
  const [html, text] = await Promise.all([
    render(component),
    render(component, { plainText: true }),
  ]);

  return { html, text };
}
