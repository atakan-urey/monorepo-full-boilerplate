/**
 * Health Module (NestJS)
 *
 * Provides health check endpoints using @nestjs/terminus.
 * Includes liveness (`/health`) and readiness (`/health/ready`) checks.
 */

import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HealthController } from './health.controller';

@Module({
  imports: [TerminusModule],
  controllers: [HealthController],
})
export class HealthModule {}
