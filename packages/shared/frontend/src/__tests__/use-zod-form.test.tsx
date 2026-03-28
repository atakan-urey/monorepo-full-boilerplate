import { describe, it, expect } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { z, ZodError } from 'zod';
import { useZodForm } from '../forms/use-zod-form';

const testSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().optional(),
});

type TestFormData = z.infer<typeof testSchema>;

describe('useZodForm', () => {
  describe('initialization', () => {
    it('should initialize with default values', () => {
      const { result } = renderHook(() =>
        useZodForm({
          schema: testSchema,
          defaultValues: {
            email: 'test@example.com',
            password: '123456',
          },
        }),
      );

      expect(result.current.getValues('email')).toBe('test@example.com');
      expect(result.current.getValues('password')).toBe('123456');
    });

    it('should initialize without default values', () => {
      const { result } = renderHook(() =>
        useZodForm({
          schema: testSchema,
        }),
      );

      expect(result.current.getValues('email')).toBeUndefined();
    });
  });

  describe('validation', () => {
    it('should validate on submit', async () => {
      const { result } = renderHook(() =>
        useZodForm({
          schema: testSchema,
          defaultValues: {
            email: 'invalid-email',
            password: '123',
          },
        }),
      );

      await act(async () => {
        await result.current.trigger();
      });

      expect(result.current.formState.errors.email?.message).toBe('Invalid email');
      expect(result.current.formState.errors.password?.message).toBe(
        'Password must be at least 6 characters',
      );
    });

    it('should pass validation with valid data', async () => {
      const { result } = renderHook(() =>
        useZodForm({
          schema: testSchema,
          defaultValues: {
            email: 'test@example.com',
            password: '123456',
          },
        }),
      );

      let isValid = false;
      await act(async () => {
        isValid = await result.current.trigger();
      });

      expect(isValid).toBe(true);
      expect(result.current.formState.errors.email).toBeUndefined();
      expect(result.current.formState.errors.password).toBeUndefined();
    });
  });

  describe('setZodErrors', () => {
    it('should set errors from ZodError', async () => {
      const { result } = renderHook(() =>
        useZodForm({
          schema: testSchema,
          defaultValues: {
            email: '',
            password: '',
          },
        }),
      );

      const zodError = new ZodError([
        {
          code: 'custom',
          path: ['email'],
          message: 'Email already exists',
        },
        {
          code: 'custom',
          path: ['password'],
          message: 'Password is too weak',
        },
      ]);

      act(() => {
        result.current.setZodErrors(zodError);
      });

      await waitFor(() => {
        expect(result.current.formState.errors.email?.message).toBe('Email already exists');
        expect(result.current.formState.errors.password?.message).toBe('Password is too weak');
      });
    });

    it('should handle nested path errors', async () => {
      const nestedSchema = z.object({
        user: z.object({
          email: z.string().email(),
        }),
      });

      const { result } = renderHook(() =>
        useZodForm({
          schema: nestedSchema,
          defaultValues: {
            user: { email: '' },
          },
        }),
      );

      const zodError = new ZodError([
        {
          code: 'custom',
          path: ['user', 'email'],
          message: 'Nested error',
        },
      ]);

      act(() => {
        result.current.setZodErrors(zodError);
      });

      await waitFor(() => {
        expect(result.current.formState.errors).toBeDefined();
      });
    });
  });

  describe('setFieldError', () => {
    it('should set a single field error', async () => {
      const { result } = renderHook(() =>
        useZodForm({
          schema: testSchema,
          defaultValues: {
            email: '',
            password: '',
          },
        }),
      );

      act(() => {
        result.current.setFieldError('email', 'Custom error message');
      });

      await waitFor(() => {
        expect(result.current.formState.errors.email?.message).toBe('Custom error message');
        expect(result.current.formState.errors.email?.type).toBe('manual');
      });
    });
  });

  describe('clearAllErrors', () => {
    it('should clear all errors', async () => {
      const { result } = renderHook(() =>
        useZodForm({
          schema: testSchema,
          defaultValues: {
            email: 'invalid',
            password: '123',
          },
        }),
      );

      // Trigger validation to create errors
      await act(async () => {
        await result.current.trigger();
      });

      expect(result.current.formState.errors.email).toBeDefined();

      act(() => {
        result.current.clearAllErrors();
      });

      await waitFor(() => {
        expect(result.current.formState.errors.email).toBeUndefined();
        expect(result.current.formState.errors.password).toBeUndefined();
      });
    });
  });

  describe('hasErrors', () => {
    it('should return false when no errors', () => {
      const { result } = renderHook(() =>
        useZodForm({
          schema: testSchema,
          defaultValues: {
            email: 'test@example.com',
            password: '123456',
          },
        }),
      );

      expect(result.current.hasErrors).toBe(false);
    });

    it('should return true when errors exist', async () => {
      const { result } = renderHook(() =>
        useZodForm({
          schema: testSchema,
          defaultValues: {
            email: 'invalid',
            password: '123',
          },
        }),
      );

      await act(async () => {
        await result.current.trigger();
      });

      expect(result.current.hasErrors).toBe(true);
    });
  });

  describe('form methods', () => {
    it('should expose setValue', () => {
      const { result } = renderHook(() =>
        useZodForm({
          schema: testSchema,
          defaultValues: {
            email: '',
            password: '',
          },
        }),
      );

      act(() => {
        result.current.setValue('email', 'new@example.com');
      });

      expect(result.current.getValues('email')).toBe('new@example.com');
    });

    it('should expose reset', () => {
      const { result } = renderHook(() =>
        useZodForm({
          schema: testSchema,
          defaultValues: {
            email: 'initial@example.com',
            password: '123456',
          },
        }),
      );

      act(() => {
        result.current.setValue('email', 'changed@example.com');
      });

      expect(result.current.getValues('email')).toBe('changed@example.com');

      act(() => {
        result.current.reset();
      });

      expect(result.current.getValues('email')).toBe('initial@example.com');
    });

    it('should expose watch', () => {
      const { result } = renderHook(() =>
        useZodForm({
          schema: testSchema,
          defaultValues: {
            email: 'test@example.com',
            password: '123456',
          },
        }),
      );

      const email = result.current.watch('email');
      expect(email).toBe('test@example.com');
    });

    it('should expose handleSubmit', async () => {
      const { result } = renderHook(() =>
        useZodForm({
          schema: testSchema,
          defaultValues: {
            email: 'test@example.com',
            password: '123456',
          },
        }),
      );

      let submittedData: TestFormData | null = null;

      await act(async () => {
        const onSubmit = result.current.handleSubmit((data) => {
          submittedData = data;
        });
        await onSubmit();
      });

      expect(submittedData).toEqual({
        email: 'test@example.com',
        password: '123456',
      });
    });
  });

  describe('form options', () => {
    it('should accept mode option', async () => {
      const { result } = renderHook(() =>
        useZodForm({
          schema: testSchema,
          mode: 'onChange',
          defaultValues: {
            email: '',
            password: '',
          },
        }),
      );

      act(() => {
        result.current.setValue('email', 'invalid', { shouldValidate: true });
      });

      await waitFor(() => {
        expect(result.current.formState.errors.email).toBeDefined();
      });
    });
  });
});
