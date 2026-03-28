/**
 * Email Service Tests
 *
 * Comprehensive tests for the EmailService class
 */

import {
  EmailService,
  type EmailConfig,
  type SendEmailOptions,
  type SendRawEmailOptions,
} from '../email.service';
import type { ComponentType } from 'react';
import { Resend } from 'resend';
import { render } from '@react-email/render';
import { createElement } from 'react';

// Mock resend
jest.mock('resend', () => {
  return {
    Resend: jest.fn().mockImplementation(() => ({
      emails: {
        send: jest.fn(),
      },
    })),
  };
});

// Mock @react-email/render
jest.mock('@react-email/render', () => ({
  render: jest.fn().mockResolvedValue('<html><body>Rendered Email</body></html>'),
}));

// Mock react createElement
jest.mock('react', () => ({
  createElement: jest.fn().mockReturnValue({ type: 'MockElement', props: {} }),
}));

// Get mocked versions
const MockedResend = jest.mocked(Resend);
const mockedRender = jest.mocked(render);
const mockedCreateElement = jest.mocked(createElement);

describe('EmailService', () => {
  let emailService: EmailService;
  let mockResendSend: jest.Mock;
  const mockConfig: EmailConfig = {
    apiKey: 'test-api-key',
    from: 'noreply@example.com',
    replyTo: 'support@example.com',
  };

  // Mock template component
  const MockTemplate: ComponentType<{ name: string }> = () => null;

  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();

    // Create new service instance (uses mocked Resend)
    emailService = new EmailService(mockConfig);

    // Get reference to the mocked send function via type assertion
    const serviceWithPrivates = emailService as unknown as {
      resend: { emails: { send: jest.Mock } };
    };
    mockResendSend = serviceWithPrivates.resend.emails.send;
  });

  describe('constructor', () => {
    it('should properly initialize with config', () => {
      expect(MockedResend).toHaveBeenCalledWith('test-api-key');

      const serviceWithPrivates = emailService as unknown as {
        from: string;
        defaultReplyTo: string | undefined;
      };
      expect(serviceWithPrivates.from).toBe('noreply@example.com');
      expect(serviceWithPrivates.defaultReplyTo).toBe('support@example.com');
    });

    it('should handle config without replyTo', () => {
      const configWithoutReplyTo: EmailConfig = {
        apiKey: 'test-api-key',
        from: 'noreply@example.com',
      };

      const service = new EmailService(configWithoutReplyTo);

      const serviceWithPrivates = service as unknown as {
        defaultReplyTo: string | undefined;
      };
      expect(serviceWithPrivates.defaultReplyTo).toBeUndefined();
    });
  });

  describe('send()', () => {
    const baseEmailOptions: SendEmailOptions<{ name: string }> = {
      to: 'user@example.com',
      subject: 'Test Subject',
      template: MockTemplate,
      props: { name: 'John' },
    };

    it('should render template and call Resend API with correct options', async () => {
      mockResendSend.mockResolvedValue({
        data: { id: 'email-123' },
        error: null,
      });

      const result = await emailService.send(baseEmailOptions);

      // Verify createElement was called with template and props
      expect(mockedCreateElement).toHaveBeenCalledWith(MockTemplate, { name: 'John' });

      // Verify render was called
      expect(mockedRender).toHaveBeenCalled();

      // Verify Resend API was called with correct options
      expect(mockResendSend).toHaveBeenCalledWith({
        from: 'noreply@example.com',
        to: ['user@example.com'],
        subject: 'Test Subject',
        html: '<html><body>Rendered Email</body></html>',
        reply_to: 'support@example.com',
      });

      expect(result).toEqual({
        id: 'email-123',
        success: true,
      });
    });

    it('should handle array of recipients', async () => {
      mockResendSend.mockResolvedValue({
        data: { id: 'email-456' },
        error: null,
      });

      const options: SendEmailOptions<{ name: string }> = {
        ...baseEmailOptions,
        to: ['user1@example.com', 'user2@example.com'],
      };

      await emailService.send(options);

      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          to: ['user1@example.com', 'user2@example.com'],
        }),
      );
    });

    it('should handle cc option as string', async () => {
      mockResendSend.mockResolvedValue({
        data: { id: 'email-789' },
        error: null,
      });

      const options: SendEmailOptions<{ name: string }> = {
        ...baseEmailOptions,
        cc: 'cc@example.com',
      };

      await emailService.send(options);

      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          cc: ['cc@example.com'],
        }),
      );
    });

    it('should handle cc option as array', async () => {
      mockResendSend.mockResolvedValue({
        data: { id: 'email-111' },
        error: null,
      });

      const options: SendEmailOptions<{ name: string }> = {
        ...baseEmailOptions,
        cc: ['cc1@example.com', 'cc2@example.com'],
      };

      await emailService.send(options);

      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          cc: ['cc1@example.com', 'cc2@example.com'],
        }),
      );
    });

    it('should handle bcc option as string', async () => {
      mockResendSend.mockResolvedValue({
        data: { id: 'email-222' },
        error: null,
      });

      const options: SendEmailOptions<{ name: string }> = {
        ...baseEmailOptions,
        bcc: 'bcc@example.com',
      };

      await emailService.send(options);

      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          bcc: ['bcc@example.com'],
        }),
      );
    });

    it('should handle bcc option as array', async () => {
      mockResendSend.mockResolvedValue({
        data: { id: 'email-333' },
        error: null,
      });

      const options: SendEmailOptions<{ name: string }> = {
        ...baseEmailOptions,
        bcc: ['bcc1@example.com', 'bcc2@example.com'],
      };

      await emailService.send(options);

      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          bcc: ['bcc1@example.com', 'bcc2@example.com'],
        }),
      );
    });

    it('should handle attachments', async () => {
      mockResendSend.mockResolvedValue({
        data: { id: 'email-444' },
        error: null,
      });

      const options: SendEmailOptions<{ name: string }> = {
        ...baseEmailOptions,
        attachments: [
          {
            filename: 'document.pdf',
            content: Buffer.from('PDF content'),
            contentType: 'application/pdf',
          },
          {
            filename: 'image.png',
            content: 'base64content',
          },
        ],
      };

      await emailService.send(options);

      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          attachments: [
            {
              filename: 'document.pdf',
              content: Buffer.from('PDF content'),
            },
            {
              filename: 'image.png',
              content: 'base64content',
            },
          ],
        }),
      );
    });

    it('should override default replyTo with option replyTo', async () => {
      mockResendSend.mockResolvedValue({
        data: { id: 'email-555' },
        error: null,
      });

      const options: SendEmailOptions<{ name: string }> = {
        ...baseEmailOptions,
        replyTo: 'custom-reply@example.com',
      };

      await emailService.send(options);

      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          reply_to: 'custom-reply@example.com',
        }),
      );
    });

    it('should not set reply_to when no default and no option replyTo', async () => {
      const serviceWithoutReplyTo = new EmailService({
        apiKey: 'test-api-key',
        from: 'noreply@example.com',
      });

      const serviceWithPrivates = serviceWithoutReplyTo as unknown as {
        resend: { emails: { send: jest.Mock } };
      };
      const mockSend = serviceWithPrivates.resend.emails.send;
      mockSend.mockResolvedValue({
        data: { id: 'email-666' },
        error: null,
      });

      await serviceWithoutReplyTo.send(baseEmailOptions);

      const callArgs = mockSend.mock.calls[0][0] as Record<string, unknown>;
      expect(callArgs).not.toHaveProperty('reply_to');
    });

    it('should throw error when Resend API returns error', async () => {
      mockResendSend.mockResolvedValue({
        data: null,
        error: { message: 'Invalid API key' },
      });

      await expect(emailService.send(baseEmailOptions)).rejects.toThrow(
        'Failed to send email: Invalid API key',
      );
    });

    it('should return empty id when data.id is undefined', async () => {
      mockResendSend.mockResolvedValue({
        data: {},
        error: null,
      });

      const result = await emailService.send(baseEmailOptions);

      expect(result).toEqual({
        id: '',
        success: true,
      });
    });

    it('should handle all options together', async () => {
      mockResendSend.mockResolvedValue({
        data: { id: 'email-777' },
        error: null,
      });

      const options: SendEmailOptions<{ name: string }> = {
        ...baseEmailOptions,
        to: ['user1@example.com', 'user2@example.com'],
        cc: ['cc@example.com'],
        bcc: 'bcc@example.com',
        replyTo: 'reply@example.com',
        attachments: [{ filename: 'file.txt', content: 'content' }],
      };

      await emailService.send(options);

      expect(mockResendSend).toHaveBeenCalledWith({
        from: 'noreply@example.com',
        to: ['user1@example.com', 'user2@example.com'],
        subject: 'Test Subject',
        html: '<html><body>Rendered Email</body></html>',
        cc: ['cc@example.com'],
        bcc: ['bcc@example.com'],
        reply_to: 'reply@example.com',
        attachments: [{ filename: 'file.txt', content: 'content' }],
      });
    });
  });

  describe('sendRaw()', () => {
    const baseRawOptions: SendRawEmailOptions = {
      to: 'user@example.com',
      subject: 'Test Subject',
      html: '<html><body>Raw HTML content</body></html>',
    };

    it('should send raw HTML email', async () => {
      mockResendSend.mockResolvedValue({
        data: { id: 'raw-email-123' },
        error: null,
      });

      const result = await emailService.sendRaw(baseRawOptions);

      expect(mockResendSend).toHaveBeenCalledWith({
        from: 'noreply@example.com',
        to: ['user@example.com'],
        subject: 'Test Subject',
        html: '<html><body>Raw HTML content</body></html>',
        reply_to: 'support@example.com',
      });

      expect(result).toEqual({
        id: 'raw-email-123',
        success: true,
      });
    });

    it('should handle array of recipients', async () => {
      mockResendSend.mockResolvedValue({
        data: { id: 'raw-email-456' },
        error: null,
      });

      const options: SendRawEmailOptions = {
        ...baseRawOptions,
        to: ['user1@example.com', 'user2@example.com'],
      };

      await emailService.sendRaw(options);

      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          to: ['user1@example.com', 'user2@example.com'],
        }),
      );
    });

    it('should include text option when provided', async () => {
      mockResendSend.mockResolvedValue({
        data: { id: 'raw-email-789' },
        error: null,
      });

      const options: SendRawEmailOptions = {
        ...baseRawOptions,
        text: 'Plain text version',
      };

      await emailService.sendRaw(options);

      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          text: 'Plain text version',
        }),
      );
    });

    it('should handle cc option as string', async () => {
      mockResendSend.mockResolvedValue({
        data: { id: 'raw-email-111' },
        error: null,
      });

      const options: SendRawEmailOptions = {
        ...baseRawOptions,
        cc: 'cc@example.com',
      };

      await emailService.sendRaw(options);

      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          cc: ['cc@example.com'],
        }),
      );
    });

    it('should handle cc option as array', async () => {
      mockResendSend.mockResolvedValue({
        data: { id: 'raw-email-222' },
        error: null,
      });

      const options: SendRawEmailOptions = {
        ...baseRawOptions,
        cc: ['cc1@example.com', 'cc2@example.com'],
      };

      await emailService.sendRaw(options);

      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          cc: ['cc1@example.com', 'cc2@example.com'],
        }),
      );
    });

    it('should handle bcc option as string', async () => {
      mockResendSend.mockResolvedValue({
        data: { id: 'raw-email-333' },
        error: null,
      });

      const options: SendRawEmailOptions = {
        ...baseRawOptions,
        bcc: 'bcc@example.com',
      };

      await emailService.sendRaw(options);

      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          bcc: ['bcc@example.com'],
        }),
      );
    });

    it('should handle bcc option as array', async () => {
      mockResendSend.mockResolvedValue({
        data: { id: 'raw-email-444' },
        error: null,
      });

      const options: SendRawEmailOptions = {
        ...baseRawOptions,
        bcc: ['bcc1@example.com', 'bcc2@example.com'],
      };

      await emailService.sendRaw(options);

      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          bcc: ['bcc1@example.com', 'bcc2@example.com'],
        }),
      );
    });

    it('should handle attachments', async () => {
      mockResendSend.mockResolvedValue({
        data: { id: 'raw-email-555' },
        error: null,
      });

      const options: SendRawEmailOptions = {
        ...baseRawOptions,
        attachments: [
          {
            filename: 'report.pdf',
            content: Buffer.from('PDF data'),
          },
        ],
      };

      await emailService.sendRaw(options);

      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          attachments: [
            {
              filename: 'report.pdf',
              content: Buffer.from('PDF data'),
            },
          ],
        }),
      );
    });

    it('should override default replyTo with option replyTo', async () => {
      mockResendSend.mockResolvedValue({
        data: { id: 'raw-email-666' },
        error: null,
      });

      const options: SendRawEmailOptions = {
        ...baseRawOptions,
        replyTo: 'custom@example.com',
      };

      await emailService.sendRaw(options);

      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          reply_to: 'custom@example.com',
        }),
      );
    });

    it('should not set reply_to when no default and no option replyTo', async () => {
      const serviceWithoutReplyTo = new EmailService({
        apiKey: 'test-api-key',
        from: 'noreply@example.com',
      });

      const serviceWithPrivates = serviceWithoutReplyTo as unknown as {
        resend: { emails: { send: jest.Mock } };
      };
      const mockSend = serviceWithPrivates.resend.emails.send;
      mockSend.mockResolvedValue({
        data: { id: 'raw-email-777' },
        error: null,
      });

      await serviceWithoutReplyTo.sendRaw(baseRawOptions);

      const callArgs = mockSend.mock.calls[0][0] as Record<string, unknown>;
      expect(callArgs).not.toHaveProperty('reply_to');
    });

    it('should throw error when Resend API returns error', async () => {
      mockResendSend.mockResolvedValue({
        data: null,
        error: { message: 'Rate limit exceeded' },
      });

      await expect(emailService.sendRaw(baseRawOptions)).rejects.toThrow(
        'Failed to send email: Rate limit exceeded',
      );
    });

    it('should return empty id when data.id is undefined', async () => {
      mockResendSend.mockResolvedValue({
        data: {},
        error: null,
      });

      const result = await emailService.sendRaw(baseRawOptions);

      expect(result).toEqual({
        id: '',
        success: true,
      });
    });

    it('should handle all options together', async () => {
      mockResendSend.mockResolvedValue({
        data: { id: 'raw-email-888' },
        error: null,
      });

      const options: SendRawEmailOptions = {
        to: ['user1@example.com', 'user2@example.com'],
        subject: 'Full Options Test',
        html: '<html>Content</html>',
        text: 'Plain text',
        cc: 'cc@example.com',
        bcc: ['bcc1@example.com', 'bcc2@example.com'],
        replyTo: 'reply@example.com',
        attachments: [{ filename: 'file.txt', content: 'data' }],
      };

      await emailService.sendRaw(options);

      expect(mockResendSend).toHaveBeenCalledWith({
        from: 'noreply@example.com',
        to: ['user1@example.com', 'user2@example.com'],
        subject: 'Full Options Test',
        html: '<html>Content</html>',
        text: 'Plain text',
        cc: ['cc@example.com'],
        bcc: ['bcc1@example.com', 'bcc2@example.com'],
        reply_to: 'reply@example.com',
        attachments: [{ filename: 'file.txt', content: 'data' }],
      });
    });
  });

  describe('sendBatch()', () => {
    const batchEmails: SendEmailOptions<{ name: string }>[] = [
      {
        to: 'user1@example.com',
        subject: 'Email 1',
        template: MockTemplate,
        props: { name: 'User 1' },
      },
      {
        to: 'user2@example.com',
        subject: 'Email 2',
        template: MockTemplate,
        props: { name: 'User 2' },
      },
      {
        to: 'user3@example.com',
        subject: 'Email 3',
        template: MockTemplate,
        props: { name: 'User 3' },
      },
    ];

    it('should send multiple emails successfully', async () => {
      mockResendSend
        .mockResolvedValueOnce({ data: { id: 'batch-1' }, error: null })
        .mockResolvedValueOnce({ data: { id: 'batch-2' }, error: null })
        .mockResolvedValueOnce({ data: { id: 'batch-3' }, error: null });

      const results = await emailService.sendBatch(batchEmails);

      expect(mockResendSend).toHaveBeenCalledTimes(3);
      expect(results).toEqual([
        { id: 'batch-1', success: true },
        { id: 'batch-2', success: true },
        { id: 'batch-3', success: true },
      ]);
    });

    it('should handle partial failures', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      mockResendSend
        .mockResolvedValueOnce({ data: { id: 'batch-1' }, error: null })
        .mockResolvedValueOnce({ data: null, error: { message: 'Invalid recipient' } })
        .mockResolvedValueOnce({ data: { id: 'batch-3' }, error: null });

      const results = await emailService.sendBatch(batchEmails);

      expect(results).toEqual([
        { id: 'batch-1', success: true },
        { id: '', success: false },
        { id: 'batch-3', success: true },
      ]);

      expect(consoleSpy).toHaveBeenCalledWith('Failed to send email 1:', expect.any(Error));

      consoleSpy.mockRestore();
    });

    it('should handle all failures', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      mockResendSend
        .mockResolvedValueOnce({ data: null, error: { message: 'Error 1' } })
        .mockResolvedValueOnce({ data: null, error: { message: 'Error 2' } })
        .mockResolvedValueOnce({ data: null, error: { message: 'Error 3' } });

      const results = await emailService.sendBatch(batchEmails);

      expect(results).toEqual([
        { id: '', success: false },
        { id: '', success: false },
        { id: '', success: false },
      ]);

      expect(consoleSpy).toHaveBeenCalledTimes(3);
      consoleSpy.mockRestore();
    });

    it('should return empty array for empty input', async () => {
      const results = await emailService.sendBatch([]);

      expect(results).toEqual([]);
      expect(mockResendSend).not.toHaveBeenCalled();
    });

    it('should use Promise.allSettled for concurrent sending', async () => {
      const allSettledSpy = jest.spyOn(Promise, 'allSettled');

      mockResendSend.mockResolvedValue({ data: { id: 'test' }, error: null });

      await emailService.sendBatch(batchEmails);

      expect(allSettledSpy).toHaveBeenCalled();
      allSettledSpy.mockRestore();
    });

    it('should handle single email in batch', async () => {
      mockResendSend.mockResolvedValue({ data: { id: 'single' }, error: null });

      const results = await emailService.sendBatch([batchEmails[0]]);

      expect(results).toEqual([{ id: 'single', success: true }]);
      expect(mockResendSend).toHaveBeenCalledTimes(1);
    });
  });
});
