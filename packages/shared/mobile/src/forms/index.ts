// Re-export from local copy (decoupled from shared-frontend)
export { useZodForm } from './use-zod-form';
export type { UseZodFormOptions, UseZodFormReturn, InferFormData } from './use-zod-form';

// Note: Platform-specific form components (FormInput, FormSelect, FormCheckbox)
// should be implemented in the mobile template using React Native components.

// Re-export commonly used types from react-hook-form
export type {
  UseFormReturn,
  FieldValues,
  FieldErrors,
  Path,
  Control,
  SubmitHandler,
} from 'react-hook-form';
