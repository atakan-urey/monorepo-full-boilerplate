import { Page, Locator, expect } from '@playwright/test';

/**
 * Base Page Object
 *
 * Common functionality shared across all page objects
 */
export abstract class BasePage {
  protected readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /**
   * Navigate to the page
   */
  abstract goto(): Promise<void>;

  /**
   * Check if the page is loaded
   */
  abstract isLoaded(): Promise<boolean>;

  /**
   * Wait for page to be fully loaded
   */
  async waitForLoad(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Get page title
   */
  async getTitle(): Promise<string> {
    return this.page.title();
  }

  /**
   * Get current URL
   */
  getUrl(): string {
    return this.page.url();
  }

  /**
   * Take a screenshot
   */
  async screenshot(name: string): Promise<void> {
    await this.page.screenshot({
      path: `test-results/screenshots/${name}.png`,
      fullPage: true,
    });
  }

  /**
   * Wait for toast notification
   */
  async waitForToast(message?: string): Promise<Locator> {
    const toast = message
      ? this.page.locator('[role="alert"]', { hasText: message })
      : this.page.locator('[role="alert"]');
    await expect(toast).toBeVisible({ timeout: 5000 });
    return toast;
  }

  /**
   * Wait for error message
   */
  async waitForError(message?: string): Promise<Locator> {
    const error = message
      ? this.page.locator('[data-testid="error-message"], .error-message', { hasText: message })
      : this.page.locator('[data-testid="error-message"], .error-message');
    await expect(error).toBeVisible({ timeout: 5000 });
    return error;
  }

  /**
   * Check if element is visible
   */
  async isVisible(locator: Locator): Promise<boolean> {
    return locator.isVisible();
  }

  /**
   * Fill input field by label
   */
  async fillByLabel(label: string, value: string): Promise<void> {
    await this.page.getByLabel(label).fill(value);
  }

  /**
   * Fill input field by name attribute
   */
  async fillByName(name: string, value: string): Promise<void> {
    await this.page.locator(`[name="${name}"]`).fill(value);
  }

  /**
   * Click button by text
   */
  async clickButton(text: string): Promise<void> {
    await this.page.getByRole('button', { name: text }).click();
  }

  /**
   * Click link by text
   */
  async clickLink(text: string): Promise<void> {
    await this.page.getByRole('link', { name: text }).click();
  }

  /**
   * Wait for URL to match pattern
   */
  async waitForUrl(urlPattern: string | RegExp): Promise<void> {
    await this.page.waitForURL(urlPattern);
  }

  /**
   * Wait for navigation
   */
  async waitForNavigation(): Promise<void> {
    await this.page.waitForLoadState('domcontentloaded');
  }

  /**
   * Check checkbox by label
   */
  async checkByLabel(label: string): Promise<void> {
    await this.page.getByLabel(label).check();
  }

  /**
   * Uncheck checkbox by label
   */
  async uncheckByLabel(label: string): Promise<void> {
    await this.page.getByLabel(label).uncheck();
  }
}
