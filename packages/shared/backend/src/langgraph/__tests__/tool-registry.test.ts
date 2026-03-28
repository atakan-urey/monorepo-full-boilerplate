/**
 * ToolRegistry unit tests.
 *
 * Verifies AsyncLocalStorage-based context injection, single-key
 * retrieval, nested context isolation, and ToolNode creation.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

// --- Mocks ---------------------------------------------------------------

jest.mock(
  '@langchain/langgraph/prebuilt',
  () => {
    const MockToolNode = jest
      .fn()
      .mockImplementation((tools: unknown[]) => ({
        _tools: tools,
        _type: 'tool-node',
      }));
    return { ToolNode: MockToolNode };
  },
  { virtual: true },
);
jest.mock(
  '@langchain/core/tools',
  () => ({ StructuredToolInterface: class {} }),
  { virtual: true },
);
jest.mock('../../logger', () => ({
  createLogger: () => ({ info: jest.fn(), error: jest.fn(), warn: jest.fn() }),
}));

import {
  runWithToolContext,
  getToolContext,
  getToolContextValue,
  createToolNode,
} from '../tool-registry';

// Retrieve the mock after module loads
const { ToolNode: MockToolNode } =
  jest.requireMock('@langchain/langgraph/prebuilt');

// --- Tests ----------------------------------------------------------------

describe('tool-registry', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('runWithToolContext()', () => {
    it('context icinde getToolContext() dogru veriyi doner', () => {
      const ctx = { userId: 'u1', projectId: 'p1' };

      runWithToolContext(ctx, () => {
        const result = getToolContext();
        expect(result).toEqual(ctx);
      });
    });

    it('async fonksiyonlarda da context korunur', async () => {
      const ctx = { userId: 'u2' };

      await runWithToolContext(ctx, async () => {
        await Promise.resolve();
        expect(getToolContext()).toEqual(ctx);
      });
    });
  });

  describe('getToolContext()', () => {
    it('context disinda bos obje doner', () => {
      const result = getToolContext();
      expect(result).toEqual({});
    });
  });

  describe('getToolContextValue()', () => {
    it('tek key cekilebilir', () => {
      runWithToolContext({ userId: 'u3', role: 'admin' }, () => {
        expect(getToolContextValue('userId')).toBe('u3');
        expect(getToolContextValue('role')).toBe('admin');
      });
    });

    it('olmayan key undefined doner', () => {
      runWithToolContext({ userId: 'u4' }, () => {
        expect(getToolContextValue('missing')).toBeUndefined();
      });
    });

    it('context disinda undefined doner', () => {
      expect(getToolContextValue('anything')).toBeUndefined();
    });
  });

  describe('nested context izolasyonu', () => {
    it('ic context dis contexti gormez', () => {
      runWithToolContext({ outer: true }, () => {
        expect(getToolContextValue('outer')).toBe(true);

        runWithToolContext({ inner: true }, () => {
          expect(getToolContextValue('inner')).toBe(true);
          expect(getToolContextValue('outer')).toBeUndefined();
        });

        expect(getToolContextValue('outer')).toBe(true);
      });
    });
  });

  describe('createToolNode()', () => {
    it('ToolNode olusturur', () => {
      const tools = [{ name: 'tool1' }] as any;
      const node = createToolNode(tools);

      expect(MockToolNode).toHaveBeenCalledWith(tools);
      expect((node as any)._type).toBe('tool-node');
    });

    it('onToolCall olmadan da calisir', () => {
      const tools = [{ name: 'tool2' }] as any;
      createToolNode(tools, {});

      expect(MockToolNode).toHaveBeenCalledWith(tools);
    });
  });
});
