/**
 * Backend Validation Schemas
 *
 * This file re-exports schemas from @boilerplate/shared-validation
 * for backward compatibility and adds backend-specific utilities.
 *
 * @deprecated Import directly from @boilerplate/shared-validation for new code
 */

import { z, ZodError, ZodType } from 'zod';

// Re-export all schemas from shared-validation
export * from '@boilerplate/shared-validation/schemas';

// Re-export utilities
export {
  zodToFormErrors,
  zodToFlatErrors,
  formatApiError,
  safeValidate,
} from '@boilerplate/shared-validation/utils';

// Re-export Zod for convenience
export { z, ZodError };
export type { ZodType };

/**
 * Validation helper - validate data against Zod schema
 *
 * @example
 * ```typescript
 * import { validateData, loginSchema } from '@boilerplate/shared-backend/validators';
 *
 * const validatedData = validateData(loginSchema, requestBody);
 * ```
 */
export const validateData = <T extends ZodType>(schema: T, data: unknown): z.infer<T> => {
  const result = schema.safeParse(data);

  if (!result.success) {
    const details = result.error.issues.reduce(
      (acc, issue) => {
        const key = issue.path.join('.');
        acc[key] = issue.message;
        return acc;
      },
      {} as Record<string, string>,
    );

    const validationError = new Error('Validation failed') as Error & {
      details: Record<string, string>;
    };
    validationError.details = details;
    throw validationError;
  }

  return result.data;
};

/**
 * @deprecated Use validateData instead
 */
export const validate = validateData;

/**
 * Type guard to check if error is a Zod validation error
 */
export function isZodError(error: unknown): error is ZodError {
  return error instanceof ZodError;
}
