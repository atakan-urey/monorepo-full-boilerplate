/**
 * Validation-related types
 *
 * These types complement the Zod schemas in @boilerplate/shared-validation
 */

// ============================================
// Validation Error Types
// ============================================

export interface ValidationFieldError {
  field: string;
  message: string;
  code: string;
}

export interface ValidationErrorResponse {
  message: string;
  errors: ValidationFieldError[];
}

// ============================================
// Form Validation State
// ============================================

export interface FormValidationState {
  isValid: boolean;
  isValidating: boolean;
  isDirty: boolean;
  isTouched: boolean;
  errors: Record<string, string>;
}

// ============================================
// Schema Metadata Types
// ============================================

export interface SchemaFieldMeta {
  name: string;
  type: string;
  required: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
  description?: string;
}

export interface SchemaMeta {
  name: string;
  fields: SchemaFieldMeta[];
}

// ============================================
// Validation Result Types
// ============================================

export type ValidationResult<T> =
  | { success: true; data: T; errors: null }
  | { success: false; data: null; errors: ValidationFieldError[] };

// ============================================
// Input Sanitization Types
// ============================================

export interface SanitizationOptions {
  trim?: boolean;
  lowercase?: boolean;
  uppercase?: boolean;
  stripHtml?: boolean;
  escapeHtml?: boolean;
}

// ============================================
// Password Validation Types
// ============================================

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'weak' | 'fair' | 'good' | 'strong' | 'very_strong';
  suggestions: string[];
}

export interface PasswordRequirements {
  minLength: number;
  maxLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumbers: boolean;
  requireSpecialChars: boolean;
}
