import {
  Controller,
  Post,
  Body,
  Res,
  HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import type { Response } from 'express';
import { HumanMessage } from '@langchain/core/messages';
import { streamToSSE } from '@boilerplate/shared-backend/langgraph';

import { buildEchoGraph } from './agents/echo-agent/graph';
import { exampleOps } from './tools/example-ops';

/** Compile the graph once at module load */
const graph = buildEchoGraph([exampleOps]);

@ApiTags('AI')
@Controller('ai')
export class AIController {
  /**
   * AI Chat endpoint -- streams the response as SSE events.
   *
   * Body:
   *   message  -- user message text
   *   tier     -- optional model tier (defaults to "chat")
   */
  @Post('chat')
  @HttpCode(200)
  @ApiOperation({ summary: 'AI Chat (SSE streaming)' })
  async chat(
    @Body() body: { message: string; tier?: string },
    @Res() res: Response,
  ) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const input = {
      messages: [new HumanMessage(body.message)],
    };

    const config = {
      configurable: {
        model_tier: body.tier ?? 'chat',
        tools: [exampleOps],
      },
    };

    try {
      const sseGenerator = streamToSSE(graph, input, config);
      for await (const chunk of sseGenerator) {
        res.write(chunk);
      }
    } catch {
      const errorPayload = JSON.stringify({
        event: 'error',
        data: { message: 'Beklenmeyen hata' },
      });
      res.write(`data: ${errorPayload}\n\n`);
    } finally {
      res.end();
    }
  }
}
