import type { PipeTransform, ArgumentMetadata } from '@nestjs/common';
import { ZodType, ZodError } from 'zod';

// ============================================
// Types
// ============================================

export interface ZodValidationErrors {
  [field: string]: string[];
}

// ============================================
// NestJS Zod Validation Pipe
// ============================================

/**
 * NestJS pipe that validates input using a Zod schema.
 *
 * @example
 * ```typescript
 * import { ZodValidationPipe } from '@boilerplate/shared-validation/pipes';
 * import { createUserSchema } from '@boilerplate/shared-validation/schemas';
 *
 * @Post()
 * @UsePipes(new ZodValidationPipe(createUserSchema))
 * async create(@Body() body: CreateUserInput) {
 *   return this.userService.create(body);
 * }
 * ```
 */
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema: ZodType) {}

  transform(value: unknown, _metadata: ArgumentMetadata): unknown {
    const result = this.schema.safeParse(value);

    if (result.success) {
      return result.data;
    }

    const formattedErrors = formatZodErrors(result.error);

    // Dynamic import to avoid hard dependency at module load time
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { BadRequestException } = require('@nestjs/common') as typeof import('@nestjs/common');
    throw new BadRequestException({
      message: 'Validation failed',
      errors: formattedErrors,
    });
  }
}

// ============================================
// Factory Function
// ============================================

/**
 * Factory function to create a ZodValidationPipe.
 * Convenient for inline usage with decorators.
 *
 * @example
 * ```typescript
 * import { ZodValidation } from '@boilerplate/shared-validation/pipes';
 * import { loginSchema } from '@boilerplate/shared-validation/schemas';
 *
 * @Post('login')
 * async login(@Body(ZodValidation(loginSchema)) body: LoginInput) {
 *   return this.authService.login(body);
 * }
 * ```
 */
export function ZodValidation(schema: ZodType): ZodValidationPipe {
  return new ZodValidationPipe(schema);
}

// ============================================
// Helpers
// ============================================

function formatZodErrors(error: ZodError): ZodValidationErrors {
  const errors: ZodValidationErrors = {};

  for (const issue of error.issues) {
    const field = issue.path.length > 0 ? issue.path.join('.') : '_root';

    if (!errors[field]) {
      errors[field] = [];
    }
    errors[field].push(issue.message);
  }

  return errors;
}
