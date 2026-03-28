'use client';

import { useForm, UseFormProps, UseFormReturn, FieldValues, Path } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z, ZodType, ZodError } from 'zod';
import { useCallback } from 'react';

// ============================================
// Types
// ============================================

export interface UseZodFormOptions<T extends FieldValues> extends Omit<
  UseFormProps<T>,
  'resolver'
> {
  schema: ZodType<T>;
}

export interface UseZodFormReturn<T extends FieldValues> extends UseFormReturn<T> {
  /** Set errors from a ZodError (e.g., from server validation) */
  setZodErrors: (error: ZodError) => void;
  /** Set a single field error */
  setFieldError: (field: Path<T>, message: string) => void;
  /** Clear all errors */
  clearAllErrors: () => void;
  /** Check if form has any errors */
  hasErrors: boolean;
}

// ============================================
// Hook
// ============================================

/**
 * useForm wrapper with Zod resolver
 *
 * @example
 * ```tsx
 * import { useZodForm } from '@boilerplate/shared-frontend/forms';
 * import { loginSchema } from '@boilerplate/shared-validation';
 *
 * function LoginForm() {
 *   const form = useZodForm({
 *     schema: loginSchema,
 *     defaultValues: { email: '', password: '' }
 *   });
 *
 *   const onSubmit = form.handleSubmit(async (data) => {
 *     // data is typed as LoginInput
 *     await login(data);
 *   });
 *
 *   return <form onSubmit={onSubmit}>...</form>;
 * }
 * ```
 */
export function useZodForm<T extends FieldValues>({
  schema,
  ...formOptions
}: UseZodFormOptions<T>): UseZodFormReturn<T> {
  const form = useForm<T>({
    ...formOptions,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema as any),
  });

  const setZodErrors = useCallback(
    (error: ZodError) => {
      error.issues.forEach((issue) => {
        const path = issue.path.join('.') as Path<T>;
        form.setError(path, {
          type: issue.code,
          message: issue.message,
        });
      });
    },
    [form],
  );

  const setFieldError = useCallback(
    (field: Path<T>, message: string) => {
      form.setError(field, { type: 'manual', message });
    },
    [form],
  );

  const clearAllErrors = useCallback(() => {
    form.clearErrors();
  }, [form]);

  const hasErrors = Object.keys(form.formState.errors).length > 0;

  return {
    ...form,
    setZodErrors,
    setFieldError,
    clearAllErrors,
    hasErrors,
  };
}

// ============================================
// Type Inference Helper
// ============================================

/**
 * Infer form data type from Zod schema
 *
 * @example
 * ```typescript
 * import { loginSchema } from '@boilerplate/shared-validation';
 *
 * type LoginFormData = InferFormData<typeof loginSchema>;
 * // LoginFormData is { email: string; password: string; rememberMe?: boolean }
 * ```
 */
export type InferFormData<T extends ZodType> = z.infer<T>;
