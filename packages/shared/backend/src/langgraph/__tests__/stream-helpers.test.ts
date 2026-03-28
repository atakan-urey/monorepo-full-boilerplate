/**
 * StreamHelpers unit tests.
 *
 * Verifies convertStreamChunk mapping for all LangGraph stream modes,
 * streamToSSE SSE formatting, and error handling.
 */

jest.mock('../../logger', () => ({
  createLogger: () => ({ info: jest.fn(), error: jest.fn(), warn: jest.fn() }),
}));

import { convertStreamChunk, streamToSSE } from '../stream-helpers';

// --- convertStreamChunk ---------------------------------------------------

describe('convertStreamChunk', () => {
  it('messages chunk -> content event', () => {
    const result = convertStreamChunk(['messages', { content: 'Merhaba' }]);

    expect(result).toEqual({
      event: 'content',
      data: { content: 'Merhaba' },
    });
  });

  it('messages chunk content yoksa bos string doner', () => {
    const result = convertStreamChunk(['messages', {}]);

    expect(result).toEqual({
      event: 'content',
      data: { content: '' },
    });
  });

  it('updates chunk (tool_call) -> tool_call event', () => {
    const payload = { tool_calls: [{ name: 'search', args: {} }] };
    const result = convertStreamChunk(['updates', payload]);

    expect(result).toEqual({
      event: 'tool_call',
      data: payload,
    });
  });

  it('updates chunk (tool_result) -> tool_result event', () => {
    const payload = { name: 'search', content: 'sonuc' };
    const result = convertStreamChunk(['updates', payload]);

    expect(result).toEqual({
      event: 'tool_result',
      data: payload,
    });
  });

  it('updates chunk (generic update) -> content event', () => {
    const payload = { someField: 'value' };
    const result = convertStreamChunk(['updates', payload]);

    expect(result).toEqual({
      event: 'content',
      data: payload,
    });
  });

  it('custom chunk -> thinking event', () => {
    const payload = { thought: 'Dusunuyorum...' };
    const result = convertStreamChunk(['custom', payload]);

    expect(result).toEqual({
      event: 'thinking',
      data: payload,
    });
  });

  it('bilinmeyen chunk -> null', () => {
    const result = convertStreamChunk(['unknown_mode', {}]);
    expect(result).toBeNull();
  });
});

// --- streamToSSE ----------------------------------------------------------

describe('streamToSSE', () => {
  it('SSE format dogrulama (data: ...\\n\\n)', async () => {
    const chunks: [string, unknown][] = [
      ['messages', { content: 'Merhaba' }],
      ['custom', { thought: 'Hmm' }],
    ];

    async function* fakeStream() {
      for (const chunk of chunks) yield chunk;
    }

    const graph = { stream: jest.fn().mockReturnValue(fakeStream()) };
    const results: string[] = [];

    for await (const line of streamToSSE(graph, { messages: [] })) {
      results.push(line);
    }

    // 2 content lines + 1 done
    expect(results).toHaveLength(3);

    // SSE format: "data: {...}\n\n"
    for (const line of results) {
      expect(line).toMatch(/^data: \{.*\}\n\n$/);
    }

    // Son event done olmali
    const lastEvent = JSON.parse(results[2].replace('data: ', '').trim());
    expect(lastEvent.event).toBe('done');
  });

  it('bilinmeyen chunk tipi filtrelenir', async () => {
    async function* fakeStream() {
      yield ['unknown_mode', {}];
      yield ['messages', { content: 'OK' }];
    }

    const graph = { stream: jest.fn().mockReturnValue(fakeStream()) };
    const results: string[] = [];

    for await (const line of streamToSSE(graph, {})) {
      results.push(line);
    }

    // 1 content + 1 done (unknown filtrelendi)
    expect(results).toHaveLength(2);
  });

  it('error durumunda error event gonderir', async () => {
    const graph = {
      stream: jest.fn().mockImplementation(() => {
        throw new Error('Test hatasi');
      }),
    };

    const results: string[] = [];

    for await (const line of streamToSSE(graph, {})) {
      results.push(line);
    }

    expect(results).toHaveLength(1);

    const errorEvent = JSON.parse(results[0].replace('data: ', '').trim());
    expect(errorEvent.event).toBe('error');
    expect(errorEvent.data.message).toBe('Test hatasi');
  });

  it('config parametreleri stream\'e iletilir', async () => {
    async function* fakeStream() {
      // bos stream
    }

    const graph = { stream: jest.fn().mockReturnValue(fakeStream()) };
    const config = { configurable: { thread_id: 't1' } };

    const results: string[] = [];
    for await (const line of streamToSSE(graph, {}, config)) {
      results.push(line);
    }

    expect(graph.stream).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        configurable: { thread_id: 't1' },
        streamMode: expect.any(Object),
      }),
    );
  });
});
