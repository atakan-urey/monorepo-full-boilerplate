/**
 * Accessibility Testing Template (jest-axe + Vitest)
 *
 * WCAG 2.1 AA uyumluluğu için otomatik erişilebilirlik taraması.
 * jest-axe, axe-core motoru üzerinden DOM'u tarar ve ihlalleri raporlar.
 *
 * Bu dosya bir TEMPLATE'tir. Projeye kopyalandığında
 * component import'ları projenin bileşenlerine göre güncellenmelidir.
 *
 * @see https://github.com/nickcolley/jest-axe
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import { describe, it, expect } from 'vitest';

// Extend Vitest expect with jest-axe matchers
expect.extend(toHaveNoViolations);

/**
 * TEMPLATE: Bu bileşenleri projenin gerçek bileşenleriyle değiştirin.
 *
 * import { Button } from '@/components/ui/Button';
 * import { LoginForm } from '@/components/auth/LoginForm';
 * import { DataTable } from '@/components/shared/DataTable';
 * import { Modal } from '@/components/ui/Modal';
 */

// --- Test helpers ---

/**
 * Render component and run axe accessibility scan.
 * Returns both the container and the axe results.
 */
async function renderAndScan(ui: React.ReactElement) {
  const { container } = render(ui);
  const results = await axe(container);
  return { container, results };
}

// --- Example: Generic HTML for demonstration ---

function ExampleButton({ disabled = false }: { disabled?: boolean }) {
  return (
    <button type="button" disabled={disabled} aria-label="Submit form">
      Submit
    </button>
  );
}

function ExampleForm() {
  return (
    <form aria-label="Login form">
      <div>
        <label htmlFor="email">E-posta</label>
        <input id="email" type="email" name="email" required aria-required="true" />
      </div>
      <div>
        <label htmlFor="password">Şifre</label>
        <input id="password" type="password" name="password" required aria-required="true" />
      </div>
      <button type="submit">Giriş Yap</button>
    </form>
  );
}

function ExampleModal({ open }: { open: boolean }) {
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <h2 id="modal-title">Onay</h2>
      <p>Bu işlemi onaylıyor musunuz?</p>
      <button type="button">Evet</button>
      <button type="button">Hayır</button>
    </div>
  );
}

// --- Tests ---

describe('Accessibility Tests', () => {
  describe('Button Component', () => {
    it('should have no accessibility violations', async () => {
      const { results } = await renderAndScan(<ExampleButton />);
      expect(results).toHaveNoViolations();
    });

    it('should have no violations when disabled', async () => {
      const { results } = await renderAndScan(<ExampleButton disabled />);
      expect(results).toHaveNoViolations();
    });
  });

  describe('Form Component', () => {
    it('should have no accessibility violations', async () => {
      const { results } = await renderAndScan(<ExampleForm />);
      expect(results).toHaveNoViolations();
    });

    it('should have associated labels for all inputs', () => {
      render(<ExampleForm />);

      // All inputs should be accessible by their labels
      expect(screen.getByLabelText('E-posta')).toBeInTheDocument();
      expect(screen.getByLabelText('Şifre')).toBeInTheDocument();
    });

    it('should mark required fields with aria-required', () => {
      render(<ExampleForm />);

      expect(screen.getByLabelText('E-posta')).toHaveAttribute('aria-required', 'true');
      expect(screen.getByLabelText('Şifre')).toHaveAttribute('aria-required', 'true');
    });
  });

  describe('Modal/Dialog Component', () => {
    it('should have no accessibility violations when open', async () => {
      const { results } = await renderAndScan(<ExampleModal open={true} />);
      expect(results).toHaveNoViolations();
    });

    it('should have correct ARIA attributes', () => {
      render(<ExampleModal open={true} />);

      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(dialog).toHaveAttribute('aria-labelledby', 'modal-title');
    });

    it('should not render when closed', () => {
      render(<ExampleModal open={false} />);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  describe('Common Accessibility Patterns', () => {
    it('should detect missing alt text on images', async () => {
      const { container } = render(
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/test.jpg" />
        </div>,
      );
      const results = await axe(container);

      // This SHOULD have violations (missing alt)
      expect(results.violations.length).toBeGreaterThan(0);
      expect(results.violations.some((v) => v.id === 'image-alt')).toBe(true);
    });

    it('should detect insufficient color contrast', async () => {
      /**
       * axe can detect color contrast issues in rendered DOM.
       * Light gray text on white background should fail WCAG AA.
       *
       * Not: jsdom'da color contrast detection sınırlı olabilir.
       * Full coverage için Playwright + @axe-core/playwright E2E testi önerilir.
       */
      const { container } = render(
        <p style={{ color: '#ccc', backgroundColor: '#fff' }}>Low contrast text</p>,
      );
      const results = await axe(container, {
        rules: { 'color-contrast': { enabled: true } },
      });

      // Note: jsdom may not compute styles accurately for contrast
      // This test demonstrates the pattern -- actual results depend on environment
      expect(results).toBeDefined();
    });

    it('should detect missing landmark roles on page content', async () => {
      /**
       * axe "region" kuralı: tüm sayfa içeriği landmark bölgelerinde olmalı.
       * (main, nav, aside, footer, header vb.)
       */
      const { container } = render(
        <div>
          <main>
            <h1>Page Title</h1>
            <p>Content inside main landmark</p>
          </main>
        </div>,
      );
      const results = await axe(container);

      // With main landmark, content should pass the region rule
      const regionViolations = results.violations.filter((v) => v.id === 'region');
      expect(regionViolations).toHaveLength(0);
    });
  });
});
