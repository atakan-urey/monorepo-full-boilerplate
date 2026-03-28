import { applyDecorators, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../guards/auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from './roles.decorator';

/**
 * Composite decorator that applies AuthGuard.
 *
 * Optionally integrates with @nestjs/swagger ApiBearerAuth
 * if the package is available.
 */
export function Auth() {
  const decorators: Array<ClassDecorator | MethodDecorator | PropertyDecorator> = [
    UseGuards(AuthGuard),
  ];

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const swagger = require('@nestjs/swagger') as { ApiBearerAuth?: () => MethodDecorator };
    if (swagger.ApiBearerAuth) {
      decorators.push(swagger.ApiBearerAuth());
    }
  } catch {
    // @nestjs/swagger is optional
  }

  return applyDecorators(...decorators);
}

/**
 * Composite decorator that applies AuthGuard + RolesGuard with specified roles.
 *
 * @param roles - Required roles for access
 */
export function AuthWithRoles(...roles: string[]) {
  const decorators: Array<ClassDecorator | MethodDecorator | PropertyDecorator> = [
    UseGuards(AuthGuard, RolesGuard),
    Roles(...roles),
  ];

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const swagger = require('@nestjs/swagger') as { ApiBearerAuth?: () => MethodDecorator };
    if (swagger.ApiBearerAuth) {
      decorators.push(swagger.ApiBearerAuth());
    }
  } catch {
    // @nestjs/swagger is optional
  }

  return applyDecorators(...decorators);
}
