/**
 * Accessibility E2E Tests (Playwright + axe-core)
 *
 * Gerçek browser'da full-page WCAG 2.1 AA erişilebilirlik taraması.
 * Component-level jest-axe testlerini tamamlayıcı niteliktedir.
 *
 * Bu dosya bir TEMPLATE'tir. Projeye kopyalandığında
 * URL'ler projeye göre güncellenmelidir.
 *
 * @see https://playwright.dev/docs/accessibility-testing
 */

import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// --- Pages to scan ---
const PAGES_TO_SCAN = [
  { name: 'Homepage', path: '/' },
  { name: 'Login', path: '/login' },
  // Add more pages as needed:
  // { name: 'Dashboard', path: '/dashboard' },
  // { name: 'Products', path: '/products' },
];

test.describe('Accessibility E2E Tests', () => {
  for (const page of PAGES_TO_SCAN) {
    test(`${page.name} should have no WCAG 2.1 AA violations`, async ({ page: browserPage }) => {
      await browserPage.goto(page.path);
      await browserPage.waitForLoadState('networkidle');

      const results = await new AxeBuilder({ page: browserPage })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();

      // Log violations for debugging
      if (results.violations.length > 0) {
        console.log(
          `Accessibility violations on ${page.name}:`,
          JSON.stringify(
            results.violations.map((v) => ({
              id: v.id,
              impact: v.impact,
              description: v.description,
              nodes: v.nodes.length,
            })),
            null,
            2,
          ),
        );
      }

      expect(results.violations).toHaveLength(0);
    });
  }

  test('keyboard navigation should work on main page', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Tab through interactive elements
    await page.keyboard.press('Tab');
    const firstFocused = await page.evaluate(() => document.activeElement?.tagName);
    expect(firstFocused).toBeDefined();

    // Focused element should have visible focus indicator
    const focusedElement = page.locator(':focus');
    if (await focusedElement.isVisible()) {
      // Check that focus is visually indicated (outline or box-shadow)
      const styles = await focusedElement.evaluate((el) => {
        const computed = window.getComputedStyle(el);
        return {
          outline: computed.outline,
          boxShadow: computed.boxShadow,
        };
      });

      // At least one focus indicator should be present
      const hasFocusIndicator =
        (styles.outline && styles.outline !== 'none' && !styles.outline.includes('0px')) ||
        (styles.boxShadow && styles.boxShadow !== 'none');

      expect(hasFocusIndicator).toBe(true);
    }
  });

  test('page should have proper heading hierarchy', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const headings = await page.evaluate(() => {
      const elements = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
      return Array.from(elements).map((el) => ({
        level: parseInt(el.tagName[1]!),
        text: el.textContent?.trim() ?? '',
      }));
    });

    if (headings.length > 0) {
      // First heading should be h1
      expect(headings[0]!.level).toBe(1);

      // No heading level should skip (e.g., h1 -> h3 without h2)
      for (let i = 1; i < headings.length; i++) {
        const current = headings[i]!.level;
        const previous = headings[i - 1]!.level;
        // Going deeper should not skip levels
        if (current > previous) {
          expect(current - previous).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  test('images should have alt text', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const imagesWithoutAlt = await page.evaluate(() => {
      const images = document.querySelectorAll('img');
      return Array.from(images)
        .filter((img) => !img.alt && !img.getAttribute('role')?.includes('presentation'))
        .map((img) => img.src);
    });

    expect(imagesWithoutAlt).toHaveLength(0);
  });

  test('interactive elements should have accessible names', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const results = await new AxeBuilder({ page })
      .withRules(['button-name', 'link-name', 'input-image-alt', 'label'])
      .analyze();

    expect(results.violations).toHaveLength(0);
  });
});
