/**
 * Rate Limiting Security Tests
 *
 * NestJS @nestjs/throttler ile rate limiting enforcement testleri.
 * Threshold, header, window reset ve bypass denemelerini test eder.
 *
 * Bu dosya bir TEMPLATE'tir. Projeye kopyalandığında
 * throttle limitleri ve endpoint'ler projeye göre güncellenmelidir.
 */

import { Test, type TestingModule } from '@nestjs/testing';
import { type INestApplication, Controller, Get } from '@nestjs/common';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import supertest from 'supertest';

/**
 * Test-only controller for rate limiting verification.
 * İzole test app'i kullanır -- ana app'in rate limiter'ı ile çakışmaz.
 */
@Controller('test-rate-limit')
class TestRateLimitController {
  @Get()
  getResource() {
    return { message: 'ok' };
  }
}

describe('Rate Limiting Security Tests', () => {
  let app: INestApplication;

  // Test throttle config: 5 requests per 10 seconds
  const THROTTLE_LIMIT = 5;
  const THROTTLE_TTL_SECONDS = 10;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot([
          {
            ttl: THROTTLE_TTL_SECONDS * 1000,
            limit: THROTTLE_LIMIT,
          },
        ]),
      ],
      controllers: [TestRateLimitController],
      providers: [
        {
          provide: APP_GUARD,
          useClass: ThrottlerGuard,
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('should allow requests below the threshold', async () => {
    for (let i = 0; i < THROTTLE_LIMIT; i++) {
      const response = await supertest(app.getHttpServer()).get('/test-rate-limit');
      expect(response.status).toBe(200);
    }
  });

  it('should return 429 when threshold is exceeded', async () => {
    // Send requests up to the limit
    for (let i = 0; i < THROTTLE_LIMIT; i++) {
      await supertest(app.getHttpServer()).get('/test-rate-limit');
    }

    // This request should be rate limited
    const response = await supertest(app.getHttpServer()).get('/test-rate-limit');
    expect(response.status).toBe(429);
  });

  it('should include rate limit headers in response', async () => {
    const response = await supertest(app.getHttpServer()).get('/test-rate-limit');

    // @nestjs/throttler adds these headers
    // Header names may vary by throttler version
    const rateLimitHeader =
      response.headers['x-ratelimit-limit'] ?? response.headers['ratelimit-limit'];

    const remainingHeader =
      response.headers['x-ratelimit-remaining'] ?? response.headers['ratelimit-remaining'];

    // At least one form of rate limit header should be present
    expect(rateLimitHeader ?? remainingHeader).toBeDefined();
  });

  it('should not bypass rate limit with different User-Agent', async () => {
    /**
     * Rate limit IP-based olmalı, User-Agent bazlı DEĞİL.
     * Farklı User-Agent ile limit bypass edilememeli.
     */

    // Exhaust the limit
    for (let i = 0; i < THROTTLE_LIMIT; i++) {
      await supertest(app.getHttpServer()).get('/test-rate-limit').set('User-Agent', `Agent-${i}`);
    }

    // Different User-Agent should still be rate limited (same IP)
    const response = await supertest(app.getHttpServer())
      .get('/test-rate-limit')
      .set('User-Agent', 'Completely-Different-Agent');

    expect(response.status).toBe(429);
  });

  it('should not bypass rate limit with X-Forwarded-For spoofing', async () => {
    /**
     * Eğer reverse proxy arkasında ThrottlerBehindProxyGuard kullanılıyorsa,
     * X-Forwarded-For spoofing ile bypass denemesi.
     *
     * Not: Bu test sadece proxy trust ayarı doğruysa anlamlıdır.
     * Trust proxy kapalıysa X-Forwarded-For zaten ignore edilir.
     */

    // Exhaust the limit
    for (let i = 0; i < THROTTLE_LIMIT; i++) {
      await supertest(app.getHttpServer()).get('/test-rate-limit');
    }

    // Try to bypass with spoofed IP
    const response = await supertest(app.getHttpServer())
      .get('/test-rate-limit')
      .set('X-Forwarded-For', '192.168.1.100');

    // Should still be 429 if proxy trust is not configured
    // (supertest connects locally, X-Forwarded-For is untrusted)
    expect(response.status).toBe(429);
  });

  it('should return proper error body on rate limit', async () => {
    // Exhaust the limit
    for (let i = 0; i < THROTTLE_LIMIT; i++) {
      await supertest(app.getHttpServer()).get('/test-rate-limit');
    }

    const response = await supertest(app.getHttpServer()).get('/test-rate-limit');

    expect(response.status).toBe(429);
    expect(response.body).toHaveProperty('message');
    expect(response.body).toHaveProperty('statusCode', 429);
  });
});
