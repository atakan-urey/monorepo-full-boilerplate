/**
 * @boilerplate/shared-utils
 *
 * Shared utility functions for date handling, object manipulation,
 * string operations, formatting, validation, and more.
 *
 * @example
 * // Import everything
 * import { format, pick, debounce, formatCurrency } from '@boilerplate/shared-utils';
 *
 * // Or import from specific modules
 * import { format, now } from '@boilerplate/shared-utils/date';
 * import { pick, omit } from '@boilerplate/shared-utils/object';
 * import { debounce, sleep } from '@boilerplate/shared-utils/function';
 * import { formatCurrency } from '@boilerplate/shared-utils/format';
 * import { safeJsonParse } from '@boilerplate/shared-utils/parse';
 * import { isValidEmail } from '@boilerplate/shared-utils/validation';
 * import { generateId } from '@boilerplate/shared-utils/id';
 */

// Date utilities (date-fns based)
export * from './date';

// Object utilities
export * from './object';

// String utilities
export * from './string';

// Function utilities
export * from './function';

// Formatting utilities
export * from './format';

// Parsing utilities
export * from './parse';

// Validation utilities
export * from './validation';

// ID generation utilities
export * from './id';
