/**
 * Form & Validation Types - Shared across Frontend and Mobile
 */

/**
 * Form field state
 */
export interface FormFieldState<T = string> {
  value: T;
  error: string | null;
  touched: boolean;
  dirty: boolean;
}

/**
 * Form state
 */
export interface FormState<T extends Record<string, unknown>> {
  values: T;
  errors: Partial<Record<keyof T, string>>;
  touched: Partial<Record<keyof T, boolean>>;
  isSubmitting: boolean;
  isValid: boolean;
  isDirty: boolean;
}

/**
 * Validation rule
 */
export interface ValidationRule<T = unknown> {
  validate: (value: T, formValues?: Record<string, unknown>) => boolean;
  message: string;
}

/**
 * Field validation schema
 */
export type ValidationSchema<T> = {
  [K in keyof T]?: ValidationRule<T[K]>[];
};

/**
 * Common validation error
 */
export interface ValidationError {
  field: string;
  message: string;
  code?: string;
}

/**
 * Server validation response
 */
export interface ServerValidationErrors {
  errors: ValidationError[];
}

/**
 * Input field types
 */
export type InputType =
  | 'text'
  | 'email'
  | 'password'
  | 'number'
  | 'tel'
  | 'url'
  | 'date'
  | 'time'
  | 'datetime'
  | 'textarea'
  | 'select'
  | 'multiselect'
  | 'checkbox'
  | 'radio'
  | 'switch'
  | 'file'
  | 'color'
  | 'range';

/**
 * Form field configuration
 */
export interface FormFieldConfig<T = unknown> {
  name: string;
  type: InputType;
  label?: string;
  placeholder?: string;
  defaultValue?: T;
  required?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  rules?: ValidationRule<T>[];
  options?: Array<{ label: string; value: T }>;
  min?: number;
  max?: number;
  step?: number;
  pattern?: string;
  autoComplete?: string;
  helperText?: string;
}

/**
 * Dynamic form configuration
 */
export interface FormConfig<T extends Record<string, unknown>> {
  fields: FormFieldConfig[];
  initialValues: Partial<T>;
  validationSchema?: ValidationSchema<T>;
  submitLabel?: string;
  resetLabel?: string;
}
