import { z, ZodError, ZodIssue } from 'zod';

// ============================================
// Form Error Types
// ============================================

export interface FormFieldError {
  message: string;
  type: string;
  path: string;
}

export interface FormErrors {
  [fieldName: string]: FormFieldError | undefined;
}

export interface FlatFormErrors {
  [fieldName: string]: string;
}

// ============================================
// Error Mapping Utilities
// ============================================

/**
 * Convert Zod errors to form-friendly error format
 * Compatible with react-hook-form setError
 */
export function zodToFormErrors(error: ZodError): FormErrors {
  const errors: FormErrors = {};

  for (const issue of error.issues) {
    const path = issue.path.join('.');
    if (!errors[path]) {
      errors[path] = {
        message: issue.message,
        type: issue.code,
        path,
      };
    }
  }

  return errors;
}

/**
 * Convert Zod errors to flat error format
 * Returns simple { fieldName: "error message" } object
 */
export function zodToFlatErrors(error: ZodError): FlatFormErrors {
  const errors: FlatFormErrors = {};

  for (const issue of error.issues) {
    const path = issue.path.join('.');
    if (!errors[path]) {
      errors[path] = issue.message;
    }
  }

  return errors;
}

/**
 * Get first error message for a specific field
 */
export function getFieldError(error: ZodError, fieldName: string): string | undefined {
  const issue = error.issues.find((i) => i.path.join('.') === fieldName);
  return issue?.message;
}

/**
 * Get all error messages for a specific field
 */
export function getFieldErrors(error: ZodError, fieldName: string): string[] {
  return error.issues.filter((i) => i.path.join('.') === fieldName).map((i) => i.message);
}

/**
 * Get all error messages as flat array
 */
export function getAllErrorMessages(error: ZodError): string[] {
  return error.issues.map((i) => i.message);
}

/**
 * Format Zod error for API response
 */
export function formatApiError(error: ZodError): {
  message: string;
  errors: Array<{ field: string; message: string; code: string }>;
} {
  return {
    message: 'Validation failed',
    errors: error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
      code: issue.code,
    })),
  };
}

// ============================================
// Validation Result Types
// ============================================

export type ValidationResult<T> =
  | { success: true; data: T; errors: null }
  | { success: false; data: null; errors: ZodError };

/**
 * Safe parse with typed result
 */
export function safeValidate<T extends z.ZodType>(
  schema: T,
  data: unknown,
): ValidationResult<z.infer<T>> {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data, errors: null };
  }
  return { success: false, data: null, errors: result.error };
}

// ============================================
// Issue Helpers
// ============================================

export function isRequiredError(issue: ZodIssue): boolean {
  return issue.code === 'invalid_type' && issue.received === 'undefined';
}

export function isTypeError(issue: ZodIssue): boolean {
  return issue.code === 'invalid_type';
}

export function isStringError(issue: ZodIssue): boolean {
  return issue.code === 'too_small' || issue.code === 'too_big';
}

export function isEnumError(issue: ZodIssue): boolean {
  return issue.code === 'invalid_enum_value';
}

export function isCustomError(issue: ZodIssue): boolean {
  return issue.code === 'custom';
}
