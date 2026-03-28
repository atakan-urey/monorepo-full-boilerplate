/**
 * Metrics Controller (NestJS)
 *
 * Exposes GET /metrics for Prometheus scraping.
 * Uses the shared Metrics singleton (via getMetrics()) which has its own
 * prom-client Registry, so we serve from that registry rather than the
 * global prom-client default register.
 */

import { Controller, Get, Res, HttpStatus } from '@nestjs/common';
import { Public } from '../../decorators/public.decorator';
import { getMetrics } from '../../../observability/metrics';

/** Minimal response interface to avoid express dependency in shared package. */
interface MetricsResponse {
  set(field: string, value: string): this;
  status(code: number): this;
  send(body: string): this;
  json(body: unknown): this;
}

@Controller('metrics')
export class MetricsController {
  @Public()
  @Get()
  async getMetrics(@Res() res: MetricsResponse): Promise<void> {
    try {
      const metrics = getMetrics();
      const registry = metrics.getRegistry();
      const output = await registry.metrics();
      res.set('Content-Type', registry.contentType);
      res.send(output);
    } catch {
      res.status(HttpStatus.SERVICE_UNAVAILABLE).json({ error: 'Metrics not available' });
    }
  }
}
