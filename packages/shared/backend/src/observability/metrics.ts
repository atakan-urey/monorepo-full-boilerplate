import * as promClient from 'prom-client';

export interface MetricsConfig {
  serviceName: string;
  enableDefaultMetrics?: boolean;
  prefix?: string;
}

/**
 * Metrics collector class
 * Wraps prometheus client and provides utility methods
 */
export class Metrics {
  private registry: promClient.Registry;
  private serviceName: string;
  private prefix: string;

  // HTTP metrics
  public httpRequestDuration: promClient.Histogram;
  public httpRequestTotal: promClient.Counter;
  public httpRequestErrors: promClient.Counter;
  public httpRequestsInProgress: promClient.Gauge;

  private customMetrics: Map<string, promClient.Metric> = new Map();

  constructor(config: MetricsConfig) {
    this.serviceName = config.serviceName;
    this.prefix = config.prefix || config.serviceName.replace(/-/g, '_');
    this.registry = new promClient.Registry();

    this.registry.setDefaultLabels({
      service: this.serviceName,
      environment: process.env['NODE_ENV'] || 'development',
    });

    if (config.enableDefaultMetrics !== false) {
      promClient.collectDefaultMetrics({
        register: this.registry,
        prefix: `${this.prefix}_`,
      });
    }

    this.httpRequestDuration = new promClient.Histogram({
      name: `${this.prefix}_http_request_duration_seconds`,
      help: 'Duration of HTTP requests in seconds',
      labelNames: ['method', 'route', 'status_code'],
      buckets: [0.001, 0.01, 0.1, 0.5, 1, 2, 5, 10],
      registers: [this.registry],
    });

    this.httpRequestTotal = new promClient.Counter({
      name: `${this.prefix}_http_requests_total`,
      help: 'Total number of HTTP requests',
      labelNames: ['method', 'route', 'status_code'],
      registers: [this.registry],
    });

    this.httpRequestErrors = new promClient.Counter({
      name: `${this.prefix}_http_request_errors_total`,
      help: 'Total number of HTTP request errors',
      labelNames: ['method', 'route', 'status_code', 'error_type'],
      registers: [this.registry],
    });

    this.httpRequestsInProgress = new promClient.Gauge({
      name: `${this.prefix}_http_requests_in_progress`,
      help: 'Number of HTTP requests currently being processed',
      labelNames: ['method', 'route'],
      registers: [this.registry],
    });
  }

  createCounter(name: string, help: string, labelNames: string[] = []): promClient.Counter {
    const fullName = `${this.prefix}_${name}`;

    if (this.customMetrics.has(fullName)) {
      return this.customMetrics.get(fullName) as promClient.Counter;
    }

    const counter = new promClient.Counter({
      name: fullName,
      help,
      labelNames,
      registers: [this.registry],
    });

    this.customMetrics.set(fullName, counter);
    return counter;
  }

  createGauge(name: string, help: string, labelNames: string[] = []): promClient.Gauge {
    const fullName = `${this.prefix}_${name}`;

    if (this.customMetrics.has(fullName)) {
      return this.customMetrics.get(fullName) as promClient.Gauge;
    }

    const gauge = new promClient.Gauge({
      name: fullName,
      help,
      labelNames,
      registers: [this.registry],
    });

    this.customMetrics.set(fullName, gauge);
    return gauge;
  }

  createHistogram(
    name: string,
    help: string,
    labelNames: string[] = [],
    buckets?: number[],
  ): promClient.Histogram {
    const fullName = `${this.prefix}_${name}`;

    if (this.customMetrics.has(fullName)) {
      return this.customMetrics.get(fullName) as promClient.Histogram;
    }

    const histogram = new promClient.Histogram({
      name: fullName,
      help,
      labelNames,
      ...(buckets ? { buckets } : {}),
      registers: [this.registry],
    });

    this.customMetrics.set(fullName, histogram);
    return histogram;
  }

  getMetric(name: string): promClient.Metric | undefined {
    const fullName = `${this.prefix}_${name}`;
    return this.customMetrics.get(fullName);
  }

  async getMetrics(): Promise<string> {
    return this.registry.metrics();
  }

  getRegistry(): promClient.Registry {
    return this.registry;
  }

  clear(): void {
    this.registry.clear();
    this.customMetrics.clear();
  }
}

let defaultMetrics: Metrics | null = null;

export const initializeMetrics = (config: MetricsConfig): Metrics => {
  defaultMetrics = new Metrics(config);
  return defaultMetrics;
};

export const getMetrics = (): Metrics => {
  if (!defaultMetrics) {
    throw new Error('Metrics not initialized. Call initializeMetrics() first.');
  }
  return defaultMetrics;
};
