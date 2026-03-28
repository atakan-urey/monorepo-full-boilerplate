import { FieldErrors, FieldValues, Path } from 'react-hook-form';

// ============================================
// Form State Utilities
// ============================================

/**
 * Get the first error message from form errors
 */
export function getFirstError<T extends FieldValues>(errors: FieldErrors<T>): string | undefined {
  const firstKey = Object.keys(errors)[0];
  if (!firstKey) return undefined;

  const error = errors[firstKey as keyof typeof errors];
  if (typeof error?.message === 'string') {
    return error.message;
  }
  return undefined;
}

/**
 * Get all error messages from form errors
 */
export function getAllErrors<T extends FieldValues>(errors: FieldErrors<T>): string[] {
  const messages: string[] = [];

  function extractMessages(obj: FieldErrors<FieldValues>, prefix = '') {
    for (const key in obj) {
      const error = obj[key];
      const path = prefix ? `${prefix}.${key}` : key;

      if (error?.message && typeof error.message === 'string') {
        messages.push(error.message);
      } else if (error && typeof error === 'object') {
        extractMessages(error as FieldErrors<FieldValues>, path);
      }
    }
  }

  extractMessages(errors);
  return messages;
}

/**
 * Check if a specific field has an error
 */
export function hasFieldError<T extends FieldValues>(
  errors: FieldErrors<T>,
  field: Path<T>,
): boolean {
  const parts = field.split('.');
  let current: FieldErrors<FieldValues> | undefined = errors;

  for (const part of parts) {
    if (!current || typeof current !== 'object') return false;
    current = current[part] as FieldErrors<FieldValues> | undefined;
  }

  return current !== undefined && 'message' in current;
}

/**
 * Get error message for a specific field
 */
export function getFieldErrorMessage<T extends FieldValues>(
  errors: FieldErrors<T>,
  field: Path<T>,
): string | undefined {
  const parts = field.split('.');
  let current: FieldErrors<FieldValues> | undefined = errors;

  for (const part of parts) {
    if (!current || typeof current !== 'object') return undefined;
    current = current[part] as FieldErrors<FieldValues> | undefined;
  }

  if (current && typeof current === 'object' && 'message' in current) {
    const message = (current as Record<string, unknown>)['message'];
    return typeof message === 'string' ? message : undefined;
  }

  return undefined;
}

// ============================================
// Form Data Utilities
// ============================================

/**
 * Transform form data for API submission
 * Removes empty strings and converts them to undefined
 */
export function cleanFormData<T extends FieldValues>(data: T): Partial<T> {
  const cleaned: Partial<T> = {};

  for (const key in data) {
    const value = data[key];

    if (value === '') {
      continue;
    }

    if (value !== null && value !== undefined) {
      cleaned[key] = value;
    }
  }

  return cleaned;
}

/**
 * Flatten nested form data for API submission
 */
export function flattenFormData(data: Record<string, unknown>): FormData {
  const formData = new FormData();

  function appendValue(key: string, value: unknown) {
    if (value === null || value === undefined) {
      return;
    }

    if (value instanceof File) {
      formData.append(key, value);
    } else if (value instanceof Date) {
      formData.append(key, value.toISOString());
    } else if (Array.isArray(value)) {
      value.forEach((item, index) => {
        appendValue(`${key}[${index}]`, item);
      });
    } else if (typeof value === 'object') {
      for (const nestedKey in value) {
        appendValue(`${key}[${nestedKey}]`, (value as Record<string, unknown>)[nestedKey]);
      }
    } else {
      formData.append(key, String(value));
    }
  }

  for (const key in data) {
    appendValue(key, data[key]);
  }

  return formData;
}

// ============================================
// Default Values Utilities
// ============================================

/**
 * Merge default values with existing data
 * Useful for edit forms
 */
export function mergeWithDefaults<T extends FieldValues>(
  defaults: T,
  data: Partial<T> | null | undefined,
): T {
  if (!data) return defaults;

  const merged = { ...defaults };

  for (const key in data) {
    const value = data[key];
    if (value !== undefined && value !== null) {
      merged[key] = value as T[Extract<keyof T, string>];
    }
  }

  return merged;
}

/**
 * Extract only dirty (changed) fields from form data
 */
export function getDirtyFields<T extends FieldValues>(
  data: T,
  dirtyFields: Partial<Record<keyof T, boolean | boolean[]>>,
): Partial<T> {
  const dirty: Partial<T> = {};

  for (const key in dirtyFields) {
    if (dirtyFields[key]) {
      dirty[key] = data[key];
    }
  }

  return dirty;
}
