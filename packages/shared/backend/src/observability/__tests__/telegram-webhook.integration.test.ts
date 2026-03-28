import {
  TelegramAlertService,
  AlertmanagerWebhookPayload,
  TelegramConfig,
} from '../alerts/telegram-webhook';
import { Logger } from '../logger';

// Mock fetch globally
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('Telegram Webhook - Integration', () => {
  let mockLogger: Logger;
  const testConfig: TelegramConfig = {
    botToken: 'test-bot-token',
    chatId: '123456789',
    criticalChatId: '987654321',
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockLogger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
      debug: jest.fn(),
      child: jest.fn().mockReturnThis(),
    } as unknown as Logger;

    // Default mock: successful Telegram API response
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, result: { message_id: 1 } }),
    });
  });

  describe('TelegramAlertService', () => {
    let service: TelegramAlertService;

    beforeEach(() => {
      service = new TelegramAlertService(testConfig, mockLogger);
    });

    it('should send message to Telegram API', async () => {
      const result = await service.sendMessage('Test message');

      expect(result).toBe(true);
      expect(mockFetch).toHaveBeenCalledWith(
        `https://api.telegram.org/bot${testConfig.botToken}/sendMessage`,
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: expect.stringContaining(testConfig.chatId),
        }),
      );
    });

    it('should use critical chat ID for critical messages', async () => {
      await service.sendMessage('Critical alert', true);

      const call = mockFetch.mock.calls[0];
      const body = JSON.parse(call[1].body);
      expect(body.chat_id).toBe(testConfig.criticalChatId);
    });

    it('should handle Telegram API errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        text: async () => 'Bad Request: chat not found',
      });

      const result = await service.sendMessage('Test message');

      expect(result).toBe(false);
      expect(mockLogger.error).toHaveBeenCalled();
    });

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await service.sendMessage('Test message');

      expect(result).toBe(false);
      expect(mockLogger.error).toHaveBeenCalled();
    });

    it('should send test message', async () => {
      const result = await service.sendTestMessage();

      expect(result).toBe(true);
      const call = mockFetch.mock.calls[0];
      const body = JSON.parse(call[1].body);
      expect(body.text).toContain('Test');
    });

    describe('processAlertmanagerWebhook', () => {
      const createPayload = (
        overrides: Partial<AlertmanagerWebhookPayload> = {},
      ): AlertmanagerWebhookPayload => ({
        version: '4',
        groupKey: 'test-group',
        truncatedAlerts: 0,
        status: 'firing',
        receiver: 'telegram',
        groupLabels: {},
        commonLabels: { severity: 'warning' },
        commonAnnotations: {},
        externalURL: 'http://alertmanager:9093',
        alerts: [
          {
            status: 'firing',
            labels: {
              alertname: 'HighCPU',
              severity: 'warning',
              job: 'api-service',
            },
            annotations: {
              summary: 'CPU usage is high',
              description: 'CPU usage exceeded 80%',
            },
            startsAt: '2024-01-01T00:00:00Z',
            endsAt: '0001-01-01T00:00:00Z',
            generatorURL: 'http://prometheus:9090/graph',
            fingerprint: 'abc123',
          },
        ],
        ...overrides,
      });

      it('should process firing alert', async () => {
        const payload = createPayload();

        const result = await service.processAlertmanagerWebhook(payload);

        expect(result).toBe(true);
        expect(mockFetch).toHaveBeenCalledTimes(1);

        const body = JSON.parse(mockFetch.mock.calls[0][1].body);
        expect(body.text).toContain('HighCPU');
        expect(body.text).toContain('FIRING');
        expect(body.text).toContain('warning');
      });

      it('should process resolved alert', async () => {
        const payload = createPayload({
          status: 'resolved',
          alerts: [
            {
              status: 'resolved',
              labels: {
                alertname: 'HighCPU',
                severity: 'warning',
                job: 'api-service',
              },
              annotations: { summary: 'CPU is back to normal' },
              startsAt: '2024-01-01T00:00:00Z',
              endsAt: '2024-01-01T01:00:00Z',
              generatorURL: 'http://prometheus:9090/graph',
              fingerprint: 'abc123',
            },
          ],
        });

        const result = await service.processAlertmanagerWebhook(payload);

        expect(result).toBe(true);
        const body = JSON.parse(mockFetch.mock.calls[0][1].body);
        expect(body.text).toContain('RESOLVED');
      });

      it('should send critical alerts to critical chat', async () => {
        const payload = createPayload({
          commonLabels: { severity: 'critical' },
          alerts: [
            {
              status: 'firing',
              labels: {
                alertname: 'ServiceDown',
                severity: 'critical',
                job: 'api-service',
              },
              annotations: { summary: 'Service is down!' },
              startsAt: '2024-01-01T00:00:00Z',
              endsAt: '0001-01-01T00:00:00Z',
              generatorURL: 'http://prometheus:9090/graph',
              fingerprint: 'def456',
            },
          ],
        });

        await service.processAlertmanagerWebhook(payload);

        const body = JSON.parse(mockFetch.mock.calls[0][1].body);
        expect(body.chat_id).toBe(testConfig.criticalChatId);
      });

      it('should handle multiple alerts', async () => {
        const payload = createPayload({
          alerts: [
            {
              status: 'firing',
              labels: { alertname: 'Alert1', severity: 'warning' },
              annotations: {},
              startsAt: '2024-01-01T00:00:00Z',
              endsAt: '0001-01-01T00:00:00Z',
              generatorURL: '',
              fingerprint: 'a',
            },
            {
              status: 'firing',
              labels: { alertname: 'Alert2', severity: 'warning' },
              annotations: {},
              startsAt: '2024-01-01T00:00:00Z',
              endsAt: '0001-01-01T00:00:00Z',
              generatorURL: '',
              fingerprint: 'b',
            },
          ],
        });

        await service.processAlertmanagerWebhook(payload);

        expect(mockFetch).toHaveBeenCalledTimes(2);
      });

      it('should include runbook in firing alerts', async () => {
        const payload = createPayload({
          alerts: [
            {
              status: 'firing',
              labels: { alertname: 'TestAlert', severity: 'warning' },
              annotations: {
                summary: 'Test',
                runbook: '1. Check logs\n2. Restart service',
              },
              startsAt: '2024-01-01T00:00:00Z',
              endsAt: '0001-01-01T00:00:00Z',
              generatorURL: '',
              fingerprint: 'x',
            },
          ],
        });

        await service.processAlertmanagerWebhook(payload);

        const body = JSON.parse(mockFetch.mock.calls[0][1].body);
        expect(body.text).toContain('Runbook');
        expect(body.text).toContain('Check logs');
      });
    });
  });
});
