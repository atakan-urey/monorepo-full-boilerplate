import { DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';
import { getToolContext } from '@boilerplate/shared-backend/langgraph';

/**
 * Example tool that demonstrates the tool context pattern.
 *
 * Operations:
 *   greet -- returns a greeting from the agent
 *   time  -- returns the current local time (tr-TR)
 *   echo  -- echoes the provided input text
 */
export const exampleOps = new DynamicStructuredTool({
  name: 'example_ops',
  description: 'Örnek operasyonlar: selamlama, saat, echo.',
  schema: z.object({
    operation: z
      .enum(['greet', 'time', 'echo'])
      .describe('İşlem türü'),
    input: z
      .string()
      .optional()
      .describe('Echo için girdi metni'),
  }),
  func: async ({ operation, input }) => {
    const ctx = getToolContext();

    switch (operation) {
      case 'greet':
        return `Merhaba! Ben ${ctx.agentName ?? 'Echo Agent'}. Size nasıl yardımcı olabilirim?`;

      case 'time':
        return `Şu anki saat: ${new Date().toLocaleString('tr-TR')}`;

      case 'echo':
        return input
          ? `Echo: ${input}`
          : 'Lütfen bir metin girin.';

      default:
        return `Bilinmeyen işlem: ${operation}`;
    }
  },
});
