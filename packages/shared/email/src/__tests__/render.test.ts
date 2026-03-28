/**
 * Render Utilities Tests
 *
 * Tests for email rendering utility functions
 */

import { renderEmail, renderEmailText, renderEmailBoth } from '../utils/render';
import type { ReactElement } from 'react';
import { render } from '@react-email/render';

// Mock @react-email/render
jest.mock('@react-email/render', () => ({
  render: jest.fn(),
}));

// Get mocked version
const mockedRender = jest.mocked(render);

describe('Render Utilities', () => {
  const mockElement = { type: 'div', props: {} } as unknown as ReactElement;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('renderEmail()', () => {
    it('should render component to HTML', async () => {
      mockedRender.mockResolvedValue('<html><body>Email HTML</body></html>');

      const result = await renderEmail(mockElement);

      expect(mockedRender).toHaveBeenCalledWith(mockElement);
      expect(result).toBe('<html><body>Email HTML</body></html>');
    });

    it('should pass through render errors', async () => {
      mockedRender.mockRejectedValue(new Error('Render failed'));

      await expect(renderEmail(mockElement)).rejects.toThrow('Render failed');
    });
  });

  describe('renderEmailText()', () => {
    it('should render component to plain text', async () => {
      mockedRender.mockResolvedValue('Plain text email content');

      const result = await renderEmailText(mockElement);

      expect(mockedRender).toHaveBeenCalledWith(mockElement, { plainText: true });
      expect(result).toBe('Plain text email content');
    });

    it('should pass through render errors', async () => {
      mockedRender.mockRejectedValue(new Error('Text render failed'));

      await expect(renderEmailText(mockElement)).rejects.toThrow('Text render failed');
    });
  });

  describe('renderEmailBoth()', () => {
    it('should render both HTML and plain text', async () => {
      mockedRender
        .mockResolvedValueOnce('<html><body>HTML Content</body></html>')
        .mockResolvedValueOnce('Plain text content');

      const result = await renderEmailBoth(mockElement);

      expect(mockedRender).toHaveBeenCalledTimes(2);
      expect(mockedRender).toHaveBeenNthCalledWith(1, mockElement);
      expect(mockedRender).toHaveBeenNthCalledWith(2, mockElement, { plainText: true });

      expect(result).toEqual({
        html: '<html><body>HTML Content</body></html>',
        text: 'Plain text content',
      });
    });

    it('should run both renders in parallel', async () => {
      // Track call order with timestamps
      const callTimes: number[] = [];
      mockedRender.mockImplementation(async () => {
        callTimes.push(Date.now());
        await new Promise((resolve) => setTimeout(resolve, 10));
        return 'result';
      });

      await renderEmailBoth(mockElement);

      // Both calls should happen nearly simultaneously (within 5ms)
      expect(callTimes).toHaveLength(2);
      expect(Math.abs(callTimes[1] - callTimes[0])).toBeLessThan(5);
    });

    it('should pass through render errors from HTML render', async () => {
      mockedRender
        .mockRejectedValueOnce(new Error('HTML render failed'))
        .mockResolvedValueOnce('text');

      await expect(renderEmailBoth(mockElement)).rejects.toThrow('HTML render failed');
    });

    it('should pass through render errors from text render', async () => {
      mockedRender
        .mockResolvedValueOnce('<html></html>')
        .mockRejectedValueOnce(new Error('Text render failed'));

      await expect(renderEmailBoth(mockElement)).rejects.toThrow('Text render failed');
    });
  });
});
