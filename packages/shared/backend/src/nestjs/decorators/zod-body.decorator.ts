import { Body, Query, Param } from '@nestjs/common';
import type { ZodSchema } from 'zod';
import { ZodValidationPipe } from '../pipes/zod-validation.pipe';

/**
 * Parameter decorator that applies Zod validation to the request body.
 *
 * @param schema - Zod schema to validate against
 *
 * @example
 * ```typescript
 * @Post()
 * create(@ZodBody(CreateUserSchema) dto: CreateUserDto) {
 *   return this.userService.create(dto);
 * }
 * ```
 */
export const ZodBody = (schema: ZodSchema) => Body(new ZodValidationPipe(schema));

/**
 * Parameter decorator that applies Zod validation to query parameters.
 *
 * @param schema - Zod schema to validate against
 *
 * @example
 * ```typescript
 * @Get()
 * findAll(@ZodQuery(ListUsersQuerySchema) query: ListUsersQuery) {
 *   return this.userService.findAll(query);
 * }
 * ```
 */
export const ZodQuery = (schema: ZodSchema) => Query(new ZodValidationPipe(schema));

/**
 * Parameter decorator that applies Zod validation to route parameters.
 *
 * @param schema - Zod schema to validate against
 *
 * @example
 * ```typescript
 * @Get(':id')
 * findOne(@ZodParam(IdParamSchema) params: IdParam) {
 *   return this.userService.findOne(params.id);
 * }
 * ```
 */
export const ZodParam = (schema: ZodSchema) => Param(new ZodValidationPipe(schema));
