/**
 * Visual Regression E2E Tests (Playwright)
 *
 * Screenshot karşılaştırması ile UI değişikliklerini yakalama.
 * Desktop, mobile ve tablet viewport'larında test eder.
 *
 * Baseline screenshot'lar oluşturmak için:
 *   npx playwright test --update-snapshots
 *
 * Bu dosya bir TEMPLATE'tir. Projeye kopyalandığında
 * URL'ler ve page selector'ları projeye göre güncellenmelidir.
 *
 * @see https://playwright.dev/docs/test-snapshots
 */

import { test, expect } from '@playwright/test';

// --- Viewport Configurations ---
const VIEWPORTS = {
  desktop: { width: 1280, height: 720 },
  mobile: { width: 375, height: 667 },
  tablet: { width: 768, height: 1024 },
} as const;

// --- Screenshot Options ---
const DEFAULT_SCREENSHOT_OPTIONS = {
  maxDiffPixelRatio: 0.01,
  fullPage: true,
};

const COMPONENT_SCREENSHOT_OPTIONS = {
  maxDiffPixelRatio: 0.02, // Slightly more tolerant for component-level
};

test.describe('Visual Regression Tests', () => {
  test.describe('Homepage', () => {
    test('desktop viewport', async ({ page }) => {
      await page.setViewportSize(VIEWPORTS.desktop);
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      await expect(page).toHaveScreenshot('homepage-desktop.png', DEFAULT_SCREENSHOT_OPTIONS);
    });

    test('mobile viewport', async ({ page }) => {
      await page.setViewportSize(VIEWPORTS.mobile);
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      await expect(page).toHaveScreenshot('homepage-mobile.png', DEFAULT_SCREENSHOT_OPTIONS);
    });

    test('tablet viewport', async ({ page }) => {
      await page.setViewportSize(VIEWPORTS.tablet);
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      await expect(page).toHaveScreenshot('homepage-tablet.png', DEFAULT_SCREENSHOT_OPTIONS);
    });
  });

  test.describe('Login Page', () => {
    test('empty form state', async ({ page }) => {
      await page.setViewportSize(VIEWPORTS.desktop);
      await page.goto('/login');
      await page.waitForLoadState('networkidle');

      await expect(page).toHaveScreenshot('login-empty.png', DEFAULT_SCREENSHOT_OPTIONS);
    });

    test('form with validation errors', async ({ page }) => {
      await page.setViewportSize(VIEWPORTS.desktop);
      await page.goto('/login');
      await page.waitForLoadState('networkidle');

      // Trigger validation by submitting empty form
      const submitButton = page.getByRole('button', { name: /giriş|login|submit/i });
      if (await submitButton.isVisible()) {
        await submitButton.click();
        // Wait for validation messages
        await page.waitForTimeout(500);
      }

      await expect(page).toHaveScreenshot(
        'login-validation-errors.png',
        DEFAULT_SCREENSHOT_OPTIONS,
      );
    });
  });

  test.describe('Component States', () => {
    /**
     * TEMPLATE: Projenizin kritik component state'lerini test edin.
     *
     * Örnekler:
     * - Modal açık/kapalı
     * - Dropdown/Select açık
     * - Loading skeleton
     * - Error state
     * - Empty state
     * - Toast/notification
     */

    test('modal open state', async ({ page }) => {
      await page.setViewportSize(VIEWPORTS.desktop);
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      // Find and click a button that opens a modal
      // Replace with your actual trigger
      const modalTrigger = page.getByRole('button', { name: /oluştur|create|ekle|add/i });
      if (await modalTrigger.isVisible()) {
        await modalTrigger.click();
        await page.waitForTimeout(300); // Wait for animation

        await expect(page).toHaveScreenshot('modal-open.png', COMPONENT_SCREENSHOT_OPTIONS);
      }
    });
  });

  test.describe('Dark Mode', () => {
    test('homepage in dark mode', async ({ page }) => {
      await page.setViewportSize(VIEWPORTS.desktop);

      // Emulate dark color scheme
      await page.emulateMedia({ colorScheme: 'dark' });
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      await expect(page).toHaveScreenshot('homepage-dark.png', DEFAULT_SCREENSHOT_OPTIONS);
    });
  });

  test.describe('Responsive Navigation', () => {
    test('mobile navigation menu', async ({ page }) => {
      await page.setViewportSize(VIEWPORTS.mobile);
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      // Find and click hamburger menu
      const menuButton = page.getByRole('button', { name: /menu/i });
      if (await menuButton.isVisible()) {
        await menuButton.click();
        await page.waitForTimeout(300); // Wait for animation

        await expect(page).toHaveScreenshot('mobile-nav-open.png', COMPONENT_SCREENSHOT_OPTIONS);
      }
    });
  });
});
