/**
 * Service Orchestrator
 *
 * Utilities for orchestrating multiple services in integration tests.
 * Handles service lifecycle, health checks, and inter-service communication.
 */

import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';

export interface ServiceConfig {
  name: string;
  url: string;
  healthEndpoint?: string;
  headers?: Record<string, string>;
}

export interface ServiceInstance {
  name: string;
  url: string;
  client: AxiosInstance;
  healthy: boolean;
}

export interface HealthCheckOptions {
  timeout?: number;
  interval?: number;
  retries?: number;
}

export interface CallServiceOptions extends AxiosRequestConfig {
  retries?: number;
  retryDelay?: number;
}

/**
 * Orchestrates multiple services for integration testing
 *
 * @example
 * ```typescript
 * const orchestrator = new ServiceOrchestrator();
 *
 * // Register services
 * orchestrator.registerService({
 *   name: 'ride-service',
 *   url: 'http://localhost:3001',
 *   healthEndpoint: '/health'
 * });
 *
 * orchestrator.registerService({
 *   name: 'driver-service',
 *   url: 'http://localhost:3002',
 *   healthEndpoint: '/health'
 * });
 *
 * // Wait for all services to be healthy
 * await orchestrator.waitForHealthy(['ride-service', 'driver-service']);
 *
 * // Make API calls
 * const ride = await orchestrator.callService('ride-service', 'POST', '/api/rides', {
 *   pickup: { lat: 41.0, lng: 29.0 },
 *   dropoff: { lat: 41.1, lng: 29.1 }
 * });
 * ```
 */
export class ServiceOrchestrator {
  private services: Map<string, ServiceInstance> = new Map();
  private defaultTimeout = 5000;

  /**
   * Register a service
   */
  registerService(config: ServiceConfig): void {
    const client = axios.create({
      baseURL: config.url,
      timeout: this.defaultTimeout,
      headers: {
        'Content-Type': 'application/json',
        ...config.headers,
      },
    });

    this.services.set(config.name, {
      name: config.name,
      url: config.url,
      client,
      healthy: false,
    });
  }

  /**
   * Register multiple services at once
   */
  registerServices(configs: ServiceConfig[]): void {
    configs.forEach((config) => this.registerService(config));
  }

  /**
   * Get a registered service
   */
  getService(name: string): ServiceInstance {
    const service = this.services.get(name);
    if (!service) {
      throw new Error(`Service "${name}" not registered`);
    }
    return service;
  }

  /**
   * Check if a service is healthy
   */
  async isHealthy(name: string, healthEndpoint = '/health'): Promise<boolean> {
    const service = this.getService(name);

    try {
      const response = await service.client.get(healthEndpoint, {
        timeout: 2000,
        validateStatus: (status) => status < 500,
      });
      const healthy = response.status >= 200 && response.status < 300;
      service.healthy = healthy;
      return healthy;
    } catch {
      service.healthy = false;
      return false;
    }
  }

  /**
   * Wait for a single service to be healthy
   */
  async waitForService(
    name: string,
    options: HealthCheckOptions & { healthEndpoint?: string } = {},
  ): Promise<void> {
    const { timeout = 30000, interval = 1000, retries = 30, healthEndpoint = '/health' } = options;

    const startTime = Date.now();
    let attempts = 0;

    while (attempts < retries && Date.now() - startTime < timeout) {
      if (await this.isHealthy(name, healthEndpoint)) {
        return;
      }
      attempts++;
      await this.sleep(interval);
    }

    throw new Error(`Service "${name}" did not become healthy within ${timeout}ms`);
  }

  /**
   * Wait for multiple services to be healthy
   */
  async waitForHealthy(
    services: string[],
    options: HealthCheckOptions & { healthEndpoint?: string } = {},
  ): Promise<void> {
    const { timeout = 60000, interval = 1000, healthEndpoint = '/health' } = options;

    const startTime = Date.now();
    const pendingServices = new Set(services);

    while (pendingServices.size > 0 && Date.now() - startTime < timeout) {
      for (const serviceName of pendingServices) {
        if (await this.isHealthy(serviceName, healthEndpoint)) {
          pendingServices.delete(serviceName);
        }
      }

      if (pendingServices.size > 0) {
        await this.sleep(interval);
      }
    }

    if (pendingServices.size > 0) {
      throw new Error(
        `Services did not become healthy within ${timeout}ms: ${Array.from(pendingServices).join(', ')}`,
      );
    }
  }

  /**
   * Call a service endpoint
   */
  async callService<T = unknown>(
    serviceName: string,
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    data?: unknown,
    options: CallServiceOptions = {},
  ): Promise<T> {
    const service = this.getService(serviceName);
    const { retries = 0, retryDelay = 1000, ...axiosOptions } = options;

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const response: AxiosResponse<T> = await service.client.request({
          method,
          url: path,
          data,
          ...axiosOptions,
        });
        return response.data;
      } catch (error) {
        lastError = error as Error;
        if (attempt < retries) {
          await this.sleep(retryDelay);
        }
      }
    }

    throw lastError;
  }

  /**
   * GET request shorthand
   */
  async get<T = unknown>(
    serviceName: string,
    path: string,
    options?: CallServiceOptions,
  ): Promise<T> {
    return this.callService<T>(serviceName, 'GET', path, undefined, options);
  }

  /**
   * POST request shorthand
   */
  async post<T = unknown>(
    serviceName: string,
    path: string,
    data?: unknown,
    options?: CallServiceOptions,
  ): Promise<T> {
    return this.callService<T>(serviceName, 'POST', path, data, options);
  }

  /**
   * PUT request shorthand
   */
  async put<T = unknown>(
    serviceName: string,
    path: string,
    data?: unknown,
    options?: CallServiceOptions,
  ): Promise<T> {
    return this.callService<T>(serviceName, 'PUT', path, data, options);
  }

  /**
   * PATCH request shorthand
   */
  async patch<T = unknown>(
    serviceName: string,
    path: string,
    data?: unknown,
    options?: CallServiceOptions,
  ): Promise<T> {
    return this.callService<T>(serviceName, 'PATCH', path, data, options);
  }

  /**
   * DELETE request shorthand
   */
  async delete<T = unknown>(
    serviceName: string,
    path: string,
    options?: CallServiceOptions,
  ): Promise<T> {
    return this.callService<T>(serviceName, 'DELETE', path, undefined, options);
  }

  /**
   * Set authorization header for a service
   */
  setAuthToken(serviceName: string, token: string): void {
    const service = this.getService(serviceName);
    service.client.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  /**
   * Set authorization header for all services
   */
  setAuthTokenForAll(token: string): void {
    for (const service of this.services.values()) {
      service.client.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
  }

  /**
   * Clear authorization header for a service
   */
  clearAuthToken(serviceName: string): void {
    const service = this.getService(serviceName);
    delete service.client.defaults.headers.common['Authorization'];
  }

  /**
   * Get all registered service names
   */
  getServiceNames(): string[] {
    return Array.from(this.services.keys());
  }

  /**
   * Get health status of all services
   */
  async getAllHealthStatus(): Promise<Record<string, boolean>> {
    const status: Record<string, boolean> = {};

    for (const [name] of this.services) {
      status[name] = await this.isHealthy(name);
    }

    return status;
  }

  /**
   * Reset all services (clear state)
   */
  reset(): void {
    this.services.clear();
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

/**
 * Create a pre-configured orchestrator from environment
 */
export function createOrchestratorFromEnv(): ServiceOrchestrator {
  const orchestrator = new ServiceOrchestrator();

  // Parse SERVICE_URLS environment variable
  // Format: "service1=http://url1,service2=http://url2"
  const serviceUrls = process.env.SERVICE_URLS;
  if (serviceUrls) {
    const services = serviceUrls.split(',');
    for (const service of services) {
      const [name, url] = service.split('=');
      if (name && url) {
        orchestrator.registerService({
          name: name.trim(),
          url: url.trim(),
        });
      }
    }
  }

  return orchestrator;
}

export default ServiceOrchestrator;
