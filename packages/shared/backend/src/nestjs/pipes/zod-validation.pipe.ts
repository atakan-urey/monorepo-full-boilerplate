import {
  type PipeTransform,
  Injectable,
  BadRequestException,
  type ArgumentMetadata,
} from '@nestjs/common';
import type { ZodSchema, ZodError } from 'zod';

/**
 * NestJS pipe that validates input against a Zod schema.
 *
 * On validation failure, throws BadRequestException with formatted field errors.
 *
 * @example
 * ```typescript
 * @Post()
 * create(@Body(new ZodValidationPipe(CreateUserSchema)) dto: CreateUserDto) {
 *   return this.userService.create(dto);
 * }
 * ```
 */
@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema: ZodSchema) {}

  transform(value: unknown, _metadata: ArgumentMetadata): unknown {
    const result = this.schema.safeParse(value);

    if (!result.success) {
      const formattedErrors = this.formatErrors(result.error);
      throw new BadRequestException({
        message: 'Validation failed',
        errors: formattedErrors,
      });
    }

    return result.data;
  }

  private formatErrors(error: ZodError): Record<string, string[]> {
    const errors: Record<string, string[]> = {};

    for (const issue of error.issues) {
      const path = issue.path.length > 0 ? issue.path.join('.') : '_root';

      if (!errors[path]) {
        errors[path] = [];
      }

      errors[path].push(issue.message);
    }

    return errors;
  }
}

/**
 * Factory function for creating a ZodValidationPipe instance.
 *
 * @param schema - Zod schema to validate against
 * @returns A new ZodValidationPipe instance
 *
 * @example
 * ```typescript
 * @Post()
 * create(@Body(ZodValidation(CreateUserSchema)) dto: CreateUserDto) {
 *   return this.userService.create(dto);
 * }
 * ```
 */
export function ZodValidation(schema: ZodSchema): ZodValidationPipe {
  return new ZodValidationPipe(schema);
}
