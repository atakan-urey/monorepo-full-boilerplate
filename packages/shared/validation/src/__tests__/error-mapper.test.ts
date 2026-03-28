import { z, ZodError, ZodIssue, ZodIssueCode } from 'zod';
import {
  zodToFormErrors,
  zodToFlatErrors,
  getFieldError,
  getFieldErrors,
  getAllErrorMessages,
  formatApiError,
  safeValidate,
  isRequiredError,
  isTypeError,
  isStringError,
  isEnumError,
  isCustomError,
} from '../utils/error-mapper';

describe('Error Mapper Utilities', () => {
  // Helper to create ZodError from issues
  const createZodError = (issues: ZodIssue[]): ZodError => {
    return new ZodError(issues);
  };

  // Helper schema for testing
  const testSchema = z.object({
    email: z.string().email('Invalid email'),
    password: z.string().min(8, 'Password too short'),
    age: z.number().min(18, 'Must be 18 or older'),
    nested: z.object({
      field: z.string().min(1, 'Field required'),
    }),
  });

  // ============================================
  // zodToFormErrors Tests
  // ============================================
  describe('zodToFormErrors', () => {
    it('should convert ZodError to form errors format', () => {
      const result = testSchema.safeParse({
        email: 'invalid',
        password: 'short',
        age: 15,
        nested: { field: '' },
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        const formErrors = zodToFormErrors(result.error);

        expect(formErrors.email).toBeDefined();
        expect(formErrors.email?.message).toBe('Invalid email');
        expect(formErrors.email?.type).toBe('invalid_string');
        expect(formErrors.email?.path).toBe('email');

        expect(formErrors.password).toBeDefined();
        expect(formErrors.password?.message).toBe('Password too short');
      }
    });

    it('should handle nested paths', () => {
      const result = testSchema.safeParse({
        email: 'test@example.com',
        password: 'password123',
        age: 25,
        nested: { field: '' },
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        const formErrors = zodToFormErrors(result.error);

        expect(formErrors['nested.field']).toBeDefined();
        expect(formErrors['nested.field']?.message).toBe('Field required');
        expect(formErrors['nested.field']?.path).toBe('nested.field');
      }
    });

    it('should only keep first error per field', () => {
      const multiErrorSchema = z.object({
        value: z.string().min(5, 'Too short').max(3, 'Too long'),
      });

      const result = multiErrorSchema.safeParse({ value: 'ab' });
      expect(result.success).toBe(false);
      if (!result.success) {
        const formErrors = zodToFormErrors(result.error);
        expect(formErrors.value?.message).toBe('Too short');
      }
    });

    it('should return empty object for no errors', () => {
      const emptyError = createZodError([]);
      const formErrors = zodToFormErrors(emptyError);
      expect(formErrors).toEqual({});
    });
  });

  // ============================================
  // zodToFlatErrors Tests
  // ============================================
  describe('zodToFlatErrors', () => {
    it('should convert ZodError to flat error format', () => {
      const result = testSchema.safeParse({
        email: 'invalid',
        password: 'short',
        age: 15,
        nested: { field: '' },
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        const flatErrors = zodToFlatErrors(result.error);

        expect(flatErrors.email).toBe('Invalid email');
        expect(flatErrors.password).toBe('Password too short');
        expect(flatErrors.age).toBe('Must be 18 or older');
        expect(flatErrors['nested.field']).toBe('Field required');
      }
    });

    it('should only keep first error per field', () => {
      const multiErrorSchema = z.object({
        value: z.string().min(5, 'Too short').max(3, 'Too long'),
      });

      const result = multiErrorSchema.safeParse({ value: 'ab' });
      expect(result.success).toBe(false);
      if (!result.success) {
        const flatErrors = zodToFlatErrors(result.error);
        expect(flatErrors.value).toBe('Too short');
      }
    });

    it('should return empty object for no errors', () => {
      const emptyError = createZodError([]);
      const flatErrors = zodToFlatErrors(emptyError);
      expect(flatErrors).toEqual({});
    });
  });

  // ============================================
  // getFieldError Tests
  // ============================================
  describe('getFieldError', () => {
    it('should return first error message for a field', () => {
      const result = testSchema.safeParse({
        email: 'invalid',
        password: 'password123',
        age: 25,
        nested: { field: 'value' },
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        const error = getFieldError(result.error, 'email');
        expect(error).toBe('Invalid email');
      }
    });

    it('should return undefined for non-existent field', () => {
      const result = testSchema.safeParse({
        email: 'invalid',
        password: 'password123',
        age: 25,
        nested: { field: 'value' },
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        const error = getFieldError(result.error, 'nonexistent');
        expect(error).toBeUndefined();
      }
    });

    it('should handle nested field paths', () => {
      const result = testSchema.safeParse({
        email: 'test@example.com',
        password: 'password123',
        age: 25,
        nested: { field: '' },
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        const error = getFieldError(result.error, 'nested.field');
        expect(error).toBe('Field required');
      }
    });
  });

  // ============================================
  // getFieldErrors Tests
  // ============================================
  describe('getFieldErrors', () => {
    it('should return all error messages for a field', () => {
      const multiValidationSchema = z.object({
        value: z.string().min(5, 'Min 5').regex(/[A-Z]/, 'Needs uppercase'),
      });

      const result = multiValidationSchema.safeParse({ value: 'ab' });
      expect(result.success).toBe(false);
      if (!result.success) {
        const errors = getFieldErrors(result.error, 'value');
        expect(errors).toContain('Min 5');
        expect(errors).toContain('Needs uppercase');
        expect(errors.length).toBe(2);
      }
    });

    it('should return empty array for non-existent field', () => {
      const result = testSchema.safeParse({
        email: 'invalid',
        password: 'password123',
        age: 25,
        nested: { field: 'value' },
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        const errors = getFieldErrors(result.error, 'nonexistent');
        expect(errors).toEqual([]);
      }
    });

    it('should return single error in array for field with one error', () => {
      const result = testSchema.safeParse({
        email: 'invalid',
        password: 'password123',
        age: 25,
        nested: { field: 'value' },
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        const errors = getFieldErrors(result.error, 'email');
        expect(errors).toEqual(['Invalid email']);
      }
    });
  });

  // ============================================
  // getAllErrorMessages Tests
  // ============================================
  describe('getAllErrorMessages', () => {
    it('should return all error messages as flat array', () => {
      const result = testSchema.safeParse({
        email: 'invalid',
        password: 'short',
        age: 15,
        nested: { field: '' },
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = getAllErrorMessages(result.error);
        expect(messages).toContain('Invalid email');
        expect(messages).toContain('Password too short');
        expect(messages).toContain('Must be 18 or older');
        expect(messages).toContain('Field required');
      }
    });

    it('should return empty array for no errors', () => {
      const emptyError = createZodError([]);
      const messages = getAllErrorMessages(emptyError);
      expect(messages).toEqual([]);
    });
  });

  // ============================================
  // formatApiError Tests
  // ============================================
  describe('formatApiError', () => {
    it('should format ZodError for API response', () => {
      const result = testSchema.safeParse({
        email: 'invalid',
        password: 'short',
        age: 25,
        nested: { field: 'value' },
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        const apiError = formatApiError(result.error);

        expect(apiError.message).toBe('Validation failed');
        expect(apiError.errors).toBeInstanceOf(Array);
        expect(apiError.errors.length).toBeGreaterThan(0);

        const emailError = apiError.errors.find((e) => e.field === 'email');
        expect(emailError).toBeDefined();
        expect(emailError?.message).toBe('Invalid email');
        expect(emailError?.code).toBe('invalid_string');
      }
    });

    it('should include nested field paths', () => {
      const result = testSchema.safeParse({
        email: 'test@example.com',
        password: 'password123',
        age: 25,
        nested: { field: '' },
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        const apiError = formatApiError(result.error);

        const nestedError = apiError.errors.find((e) => e.field === 'nested.field');
        expect(nestedError).toBeDefined();
        expect(nestedError?.message).toBe('Field required');
      }
    });

    it('should return empty errors array for no validation errors', () => {
      const emptyError = createZodError([]);
      const apiError = formatApiError(emptyError);

      expect(apiError.message).toBe('Validation failed');
      expect(apiError.errors).toEqual([]);
    });
  });

  // ============================================
  // safeValidate Tests
  // ============================================
  describe('safeValidate', () => {
    it('should return success result with data for valid input', () => {
      const schema = z.object({
        name: z.string(),
        age: z.number(),
      });

      const result = safeValidate(schema, { name: 'John', age: 30 });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({ name: 'John', age: 30 });
        expect(result.errors).toBeNull();
      }
    });

    it('should return failure result with errors for invalid input', () => {
      const schema = z.object({
        name: z.string(),
        age: z.number(),
      });

      const result = safeValidate(schema, { name: 123, age: 'not a number' });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.data).toBeNull();
        expect(result.errors).toBeInstanceOf(ZodError);
      }
    });

    it('should work with complex schemas', () => {
      const schema = z.object({
        email: z.string().email(),
        password: z.string().min(8),
      });

      const validResult = safeValidate(schema, {
        email: 'test@example.com',
        password: 'password123',
      });
      expect(validResult.success).toBe(true);

      const invalidResult = safeValidate(schema, { email: 'invalid', password: 'short' });
      expect(invalidResult.success).toBe(false);
    });

    it('should preserve type inference', () => {
      const schema = z.object({
        name: z.string(),
        count: z.number().default(0),
      });

      const result = safeValidate(schema, { name: 'Test' });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe('Test');
        expect(result.data.count).toBe(0);
      }
    });
  });

  // ============================================
  // isRequiredError Tests
  // ============================================
  describe('isRequiredError', () => {
    it('should return true for required field error', () => {
      const schema = z.object({
        required: z.string(),
      });

      const result = schema.safeParse({});
      expect(result.success).toBe(false);
      if (!result.success) {
        const issue = result.error.issues[0];
        expect(isRequiredError(issue)).toBe(true);
      }
    });

    it('should return false for type mismatch error', () => {
      const schema = z.object({
        value: z.string(),
      });

      const result = schema.safeParse({ value: 123 });
      expect(result.success).toBe(false);
      if (!result.success) {
        const issue = result.error.issues[0];
        expect(isRequiredError(issue)).toBe(false);
      }
    });

    it('should return false for other error types', () => {
      const schema = z.string().min(5);

      const result = schema.safeParse('ab');
      expect(result.success).toBe(false);
      if (!result.success) {
        const issue = result.error.issues[0];
        expect(isRequiredError(issue)).toBe(false);
      }
    });
  });

  // ============================================
  // isTypeError Tests
  // ============================================
  describe('isTypeError', () => {
    it('should return true for type mismatch error', () => {
      const schema = z.string();

      const result = schema.safeParse(123);
      expect(result.success).toBe(false);
      if (!result.success) {
        const issue = result.error.issues[0];
        expect(isTypeError(issue)).toBe(true);
      }
    });

    it('should return true for undefined (required) error', () => {
      const schema = z.object({
        value: z.string(),
      });

      const result = schema.safeParse({});
      expect(result.success).toBe(false);
      if (!result.success) {
        const issue = result.error.issues[0];
        expect(isTypeError(issue)).toBe(true);
      }
    });

    it('should return false for validation error', () => {
      const schema = z.string().email();

      const result = schema.safeParse('invalid');
      expect(result.success).toBe(false);
      if (!result.success) {
        const issue = result.error.issues[0];
        expect(isTypeError(issue)).toBe(false);
      }
    });
  });

  // ============================================
  // isStringError Tests
  // ============================================
  describe('isStringError', () => {
    it('should return true for too_small error', () => {
      const schema = z.string().min(5);

      const result = schema.safeParse('ab');
      expect(result.success).toBe(false);
      if (!result.success) {
        const issue = result.error.issues[0];
        expect(isStringError(issue)).toBe(true);
      }
    });

    it('should return true for too_big error', () => {
      const schema = z.string().max(3);

      const result = schema.safeParse('toolong');
      expect(result.success).toBe(false);
      if (!result.success) {
        const issue = result.error.issues[0];
        expect(isStringError(issue)).toBe(true);
      }
    });

    it('should return false for other error types', () => {
      const schema = z.string().email();

      const result = schema.safeParse('invalid');
      expect(result.success).toBe(false);
      if (!result.success) {
        const issue = result.error.issues[0];
        expect(isStringError(issue)).toBe(false);
      }
    });
  });

  // ============================================
  // isEnumError Tests
  // ============================================
  describe('isEnumError', () => {
    it('should return true for enum validation error', () => {
      const schema = z.enum(['a', 'b', 'c']);

      const result = schema.safeParse('d');
      expect(result.success).toBe(false);
      if (!result.success) {
        const issue = result.error.issues[0];
        expect(isEnumError(issue)).toBe(true);
      }
    });

    it('should return false for other error types', () => {
      const schema = z.string().min(5);

      const result = schema.safeParse('ab');
      expect(result.success).toBe(false);
      if (!result.success) {
        const issue = result.error.issues[0];
        expect(isEnumError(issue)).toBe(false);
      }
    });
  });

  // ============================================
  // isCustomError Tests
  // ============================================
  describe('isCustomError', () => {
    it('should return true for custom validation error', () => {
      const schema = z.string().refine((val) => val.includes('@'), {
        message: 'Must include @',
      });

      const result = schema.safeParse('invalid');
      expect(result.success).toBe(false);
      if (!result.success) {
        const issue = result.error.issues[0];
        expect(isCustomError(issue)).toBe(true);
      }
    });

    it('should return false for built-in validation error', () => {
      const schema = z.string().min(5);

      const result = schema.safeParse('ab');
      expect(result.success).toBe(false);
      if (!result.success) {
        const issue = result.error.issues[0];
        expect(isCustomError(issue)).toBe(false);
      }
    });

    it('should return true for superRefine custom errors', () => {
      const schema = z
        .object({
          password: z.string(),
          confirm: z.string(),
        })
        .superRefine((data, ctx) => {
          if (data.password !== data.confirm) {
            ctx.addIssue({
              code: ZodIssueCode.custom,
              message: 'Passwords must match',
              path: ['confirm'],
            });
          }
        });

      const result = schema.safeParse({ password: 'pass1', confirm: 'pass2' });
      expect(result.success).toBe(false);
      if (!result.success) {
        const customIssue = result.error.issues.find((i) => i.path.includes('confirm'));
        expect(customIssue).toBeDefined();
        expect(isCustomError(customIssue!)).toBe(true);
      }
    });
  });

  // ============================================
  // Edge Cases and Integration Tests
  // ============================================
  describe('Edge Cases', () => {
    it('should handle deeply nested field paths', () => {
      const deepSchema = z.object({
        level1: z.object({
          level2: z.object({
            level3: z.object({
              value: z.string().min(1, 'Deep value required'),
            }),
          }),
        }),
      });

      const result = deepSchema.safeParse({
        level1: { level2: { level3: { value: '' } } },
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        const flatErrors = zodToFlatErrors(result.error);
        expect(flatErrors['level1.level2.level3.value']).toBe('Deep value required');

        const fieldError = getFieldError(result.error, 'level1.level2.level3.value');
        expect(fieldError).toBe('Deep value required');
      }
    });

    it('should handle array field paths', () => {
      const arraySchema = z.object({
        items: z.array(
          z.object({
            name: z.string().min(1, 'Item name required'),
          }),
        ),
      });

      const result = arraySchema.safeParse({
        items: [{ name: 'valid' }, { name: '' }],
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        const flatErrors = zodToFlatErrors(result.error);
        expect(flatErrors['items.1.name']).toBe('Item name required');
      }
    });

    it('should handle union type errors', () => {
      const unionSchema = z.union([z.string().email(), z.number().int()]);

      const result = unionSchema.safeParse('not-email-or-number');

      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = getAllErrorMessages(result.error);
        expect(messages.length).toBeGreaterThan(0);
      }
    });

    it('should handle optional fields correctly', () => {
      const optionalSchema = z.object({
        required: z.string().min(1, 'Required'),
        optional: z.string().min(5, 'Min 5').optional(),
      });

      const result = optionalSchema.safeParse({ required: '', optional: 'ab' });

      expect(result.success).toBe(false);
      if (!result.success) {
        const flatErrors = zodToFlatErrors(result.error);
        expect(flatErrors.required).toBe('Required');
        expect(flatErrors.optional).toBe('Min 5');
      }
    });

    it('should handle transformed values in safeValidate', () => {
      const transformSchema = z.object({
        email: z
          .string()
          .email()
          .transform((val) => val.toLowerCase()),
      });

      const result = safeValidate(transformSchema, { email: 'TEST@EXAMPLE.COM' });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('test@example.com');
      }
    });
  });
});
