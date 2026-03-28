/**
 * GraphBuilder unit tests.
 *
 * Verifies compileGraph wrapper and re-exports from @langchain/langgraph.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

// --- Mocks ---------------------------------------------------------------

const mockCompile = jest.fn().mockReturnValue({ _type: 'compiled-graph' });

jest.mock(
  '@langchain/langgraph',
  () => ({
    Annotation: 'MockAnnotation',
    END: '__end__',
    START: '__start__',
    Send: jest.fn(),
    Command: jest.fn(),
    interrupt: jest.fn(),
    StateGraph: jest.fn(),
    messagesStateReducer: jest.fn(),
  }),
  { virtual: true },
);

jest.mock(
  '@langchain/langgraph/prebuilt',
  () => ({ ToolNode: jest.fn() }),
  { virtual: true },
);

import {
  compileGraph,
  Annotation,
  END,
  START,
  StateGraph,
  ToolNode,
} from '../graph-builder';

// --- Tests ----------------------------------------------------------------

describe('graph-builder', () => {
  describe('compileGraph()', () => {
    it('graph.compile() cagirir', () => {
      const fakeGraph = { compile: mockCompile } as any;

      const result = compileGraph(fakeGraph);

      expect(mockCompile).toHaveBeenCalledWith({});
      expect(result).toEqual({ _type: 'compiled-graph' });
    });

    it('checkpointer ile compile eder', () => {
      const fakeGraph = { compile: mockCompile } as any;
      const fakeCheckpointer = { _type: 'checkpointer' } as any;

      compileGraph(fakeGraph, { checkpointer: fakeCheckpointer });

      expect(mockCompile).toHaveBeenCalledWith({
        checkpointer: fakeCheckpointer,
      });
    });

    it('options undefined ise bos config ile compile eder', () => {
      const fakeGraph = { compile: mockCompile } as any;

      compileGraph(fakeGraph, undefined);

      expect(mockCompile).toHaveBeenCalledWith({});
    });
  });

  describe('re-exports', () => {
    it('core primitives mevcut', () => {
      expect(Annotation).toBeDefined();
      expect(END).toBe('__end__');
      expect(START).toBe('__start__');
      expect(StateGraph).toBeDefined();
      expect(ToolNode).toBeDefined();
    });
  });
});
