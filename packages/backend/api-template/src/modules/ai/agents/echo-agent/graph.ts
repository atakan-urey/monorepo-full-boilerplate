import { StateGraph, END, START } from '@langchain/langgraph';
import { ToolNode } from '@langchain/langgraph/prebuilt';
import type { StructuredToolInterface } from '@langchain/core/tools';

import { EchoState } from './state';
import { respond, shouldContinue } from './nodes';

/**
 * Build and compile the echo agent graph.
 *
 * When tools are provided the graph includes a tool-call loop:
 *   START -> agent -> (tools -> agent)* -> END
 *
 * Without tools the graph is a simple pass-through:
 *   START -> agent -> END
 */
export function buildEchoGraph(tools?: StructuredToolInterface[]) {
  const graph = new StateGraph(EchoState)
    .addNode('agent', respond)
    .addEdge(START, 'agent');

  if (tools?.length) {
    const toolNode = new ToolNode(tools);
    graph
      .addNode('tools', toolNode)
      .addConditionalEdges('agent', shouldContinue, {
        tools: 'tools',
        end: END,
      })
      .addEdge('tools', 'agent');
  } else {
    graph.addEdge('agent', END);
  }

  return graph.compile();
}
