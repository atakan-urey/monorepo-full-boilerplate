import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import {
  HealthModule,
  MetricsModule,
  AuthGuard,
  TelegramWebhookModule,
} from '@boilerplate/shared-backend/nestjs';
import { envSchema } from './config/env';
import { ProductModule } from './modules/product/product.module';
import { AuthModule } from './modules/auth/auth.module';
import { AIModule } from './modules/ai/ai.module';

@Module({
  imports: [
    // Environment configuration with Zod validation
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (config: Record<string, unknown>) => {
        return envSchema.parse(config);
      },
    }),

    // TypeORM database connection
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.get<string>('DB_HOST', 'localhost'),
        port: config.get<number>('DB_PORT', 5432),
        username: config.get<string>('DB_USER', 'postgres'),
        password: config.get<string>('DB_PASSWORD', 'postgres'),
        database: config.get<string>('DB_NAME', 'boilerplate'),
        entities: [__dirname + '/models/**/*.entity{.ts,.js}'],
        migrations: [__dirname + '/migrations/**/*{.ts,.js}'],
        synchronize: false,
        logging: config.get<string>('NODE_ENV') === 'development',
      }),
    }),

    // Rate limiting
    ThrottlerModule.forRoot([
      {
        ttl: 15 * 60 * 1000,
        limit: 100,
      },
    ]),

    // Health checks
    HealthModule,

    // Prometheus metrics endpoint
    MetricsModule,

    // Telegram webhook for Alertmanager notifications (conditional: only if TELEGRAM_BOT_TOKEN is set)
    ...(process.env['TELEGRAM_BOT_TOKEN']
      ? [
          TelegramWebhookModule.registerAsync({
            useFactory: (configService: ConfigService) => ({
              botToken: configService.get<string>('TELEGRAM_BOT_TOKEN', ''),
              chatId: configService.get<string>('TELEGRAM_CHAT_ID', ''),
            }),
            inject: [ConfigService],
          }),
        ]
      : []),

    // Feature modules
    ProductModule,
    AuthModule,
    AIModule,
  ],
  providers: [
    // Global auth guard (skip with @Public())
    { provide: APP_GUARD, useClass: AuthGuard },
    // Global throttler guard
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
