/**
 * ModelProvider unit tests.
 *
 * Verifies tier resolution, ad-hoc format, caching, API key
 * resolution, and custom resolver injection.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

// --- Mocks ---------------------------------------------------------------

const mockChatGoogleGenerativeAI = jest
  .fn()
  .mockImplementation(() => ({ _type: 'gemini' }));
const mockChatAnthropic = jest
  .fn()
  .mockImplementation(() => ({ _type: 'anthropic' }));
const mockChatOpenAI = jest
  .fn()
  .mockImplementation(() => ({ _type: 'openai' }));

jest.mock(
  '@langchain/google-genai',
  () => ({ ChatGoogleGenerativeAI: mockChatGoogleGenerativeAI }),
  { virtual: true },
);
jest.mock(
  '@langchain/anthropic',
  () => ({ ChatAnthropic: mockChatAnthropic }),
  { virtual: true },
);
jest.mock(
  '@langchain/openai',
  () => ({ ChatOpenAI: mockChatOpenAI }),
  { virtual: true },
);
jest.mock(
  '@langchain/core/language_models/chat_models',
  () => ({ BaseChatModel: class {} }),
  { virtual: true },
);
jest.mock('../../logger', () => ({
  createLogger: () => ({ info: jest.fn(), error: jest.fn(), warn: jest.fn() }),
}));

import { ModelProvider } from '../model-provider';

// --- Helpers --------------------------------------------------------------

const envBackup = { ...process.env };

beforeEach(() => {
  ModelProvider.clearCache();
  ModelProvider.setApiKeyResolver(undefined as any);
  jest.clearAllMocks();
  process.env = { ...envBackup };
  process.env['GOOGLE_API_KEY'] = 'test-google-key';
  process.env['ANTHROPIC_API_KEY'] = 'test-anthropic-key';
  process.env['OPENAI_API_KEY'] = 'test-openai-key';
});

afterAll(() => {
  process.env = envBackup;
});

// --- Tests ----------------------------------------------------------------

describe('ModelProvider', () => {
  describe('get() -- ad-hoc format', () => {
    it('"gemini:model-name" dogrudan Gemini provider kullanir', async () => {
      const result = await ModelProvider.get('gemini:my-custom-model');

      expect(mockChatGoogleGenerativeAI).toHaveBeenCalledWith({
        model: 'my-custom-model',
        apiKey: 'test-google-key',
      });
      expect((result as any)._type).toBe('gemini');
    });

    it('"anthropic:claude-sonnet-4-6" Anthropic provider kullanir', async () => {
      const result = await ModelProvider.get('anthropic:claude-sonnet-4-6');

      expect(mockChatAnthropic).toHaveBeenCalledWith({
        model: 'claude-sonnet-4-6',
        anthropicApiKey: 'test-anthropic-key',
      });
      expect((result as any)._type).toBe('anthropic');
    });
  });

  describe('get() -- tier format', () => {
    it('"chat" tier varsayilan config ile calisir', async () => {
      await ModelProvider.get('chat');

      expect(mockChatGoogleGenerativeAI).toHaveBeenCalledWith({
        model: 'gemini-3-flash-preview',
        apiKey: 'test-google-key',
      });
    });

    it('"guru" tier pro model kullanir', async () => {
      await ModelProvider.get('guru');

      expect(mockChatGoogleGenerativeAI).toHaveBeenCalledWith({
        model: 'gemini-3.1-pro-preview',
        apiKey: 'test-google-key',
      });
    });

    it('bilinmeyen tier hata firlatir', async () => {
      await expect(ModelProvider.get('unknown-tier')).rejects.toThrow(
        /Bilinmeyen model tier/,
      );
    });
  });

  describe('setTier()', () => {
    it('yeni tier ekler ve get() ile kullanilir', async () => {
      ModelProvider.setTier('custom', {
        provider: 'openai',
        model: 'gpt-4o',
      });
      await ModelProvider.get('custom');

      expect(mockChatOpenAI).toHaveBeenCalledWith({
        model: 'gpt-4o',
        openAIApiKey: 'test-openai-key',
      });
    });
  });

  describe('setApiKeyResolver()', () => {
    it('custom resolver cagrilir', async () => {
      const resolver = jest.fn().mockReturnValue('custom-key');
      ModelProvider.setApiKeyResolver(resolver);

      await ModelProvider.get('chat');

      expect(resolver).toHaveBeenCalledWith('gemini');
      expect(mockChatGoogleGenerativeAI).toHaveBeenCalledWith(
        expect.objectContaining({ apiKey: 'custom-key' }),
      );
    });
  });

  describe('clearCache()', () => {
    it('cache temizlenir, sonraki get() yeni instance olusturur', async () => {
      await ModelProvider.get('chat');
      expect(mockChatGoogleGenerativeAI).toHaveBeenCalledTimes(1);

      await ModelProvider.get('chat');
      expect(mockChatGoogleGenerativeAI).toHaveBeenCalledTimes(1);

      ModelProvider.clearCache();

      await ModelProvider.get('chat');
      expect(mockChatGoogleGenerativeAI).toHaveBeenCalledTimes(2);
    });
  });

  describe('_resolveApiKey() -- env degiskenleri', () => {
    it('GOOGLE_API_KEY tanimli degilse hata firlatir', async () => {
      delete process.env['GOOGLE_API_KEY'];

      await expect(ModelProvider.get('chat')).rejects.toThrow(
        /API anahtarı bulunamadı/,
      );
    });

    it('ANTHROPIC_API_KEY tanimli degilse hata firlatir', async () => {
      delete process.env['ANTHROPIC_API_KEY'];

      await expect(
        ModelProvider.get('anthropic:claude-sonnet-4-6'),
      ).rejects.toThrow(/API anahtarı bulunamadı/);
    });
  });
});
