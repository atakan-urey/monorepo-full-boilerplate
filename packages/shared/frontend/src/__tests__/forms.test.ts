/**
 * Form Utils Unit Tests
 */

import { describe, it, expect } from 'vitest';
import {
  getFirstError,
  getAllErrors,
  hasFieldError,
  getFieldErrorMessage,
  cleanFormData,
  flattenFormData,
  mergeWithDefaults,
  getDirtyFields,
} from '../forms/form-utils';
import type { FieldErrors } from 'react-hook-form';

describe('getFirstError', () => {
  it('should return undefined for empty errors', () => {
    const errors: FieldErrors = {};
    expect(getFirstError(errors)).toBeUndefined();
  });

  it('should return the first error message', () => {
    const errors: FieldErrors = {
      email: { type: 'required', message: 'Email is required' },
      password: { type: 'required', message: 'Password is required' },
    };
    expect(getFirstError(errors)).toBe('Email is required');
  });

  it('should return undefined if no message exists', () => {
    const errors: FieldErrors = {
      email: { type: 'required' },
    };
    expect(getFirstError(errors)).toBeUndefined();
  });
});

describe('getAllErrors', () => {
  it('should return empty array for empty errors', () => {
    const errors: FieldErrors = {};
    expect(getAllErrors(errors)).toEqual([]);
  });

  it('should return all error messages', () => {
    const errors: FieldErrors = {
      email: { type: 'required', message: 'Email is required' },
      password: { type: 'minLength', message: 'Password too short' },
    };
    const messages = getAllErrors(errors);
    expect(messages).toContain('Email is required');
    expect(messages).toContain('Password too short');
    expect(messages).toHaveLength(2);
  });

  it('should handle nested errors', () => {
    const errors: FieldErrors = {
      address: {
        street: { type: 'required', message: 'Street is required' },
        city: { type: 'required', message: 'City is required' },
      } as unknown as FieldErrors[string],
    };
    const messages = getAllErrors(errors);
    expect(messages).toContain('Street is required');
    expect(messages).toContain('City is required');
  });
});

describe('hasFieldError', () => {
  it('should return false for non-existent field', () => {
    const errors: FieldErrors = {};
    expect(hasFieldError(errors, 'email')).toBe(false);
  });

  it('should return true for field with error', () => {
    const errors: FieldErrors = {
      email: { type: 'required', message: 'Email is required' },
    };
    expect(hasFieldError(errors, 'email')).toBe(true);
  });

  it('should handle nested field paths', () => {
    const errors: FieldErrors = {
      address: {
        street: { type: 'required', message: 'Street is required' },
      } as unknown as FieldErrors[string],
    };
    expect(hasFieldError(errors, 'address.street')).toBe(true);
    expect(hasFieldError(errors, 'address.city')).toBe(false);
  });
});

describe('getFieldErrorMessage', () => {
  it('should return undefined for non-existent field', () => {
    const errors: FieldErrors = {};
    expect(getFieldErrorMessage(errors, 'email')).toBeUndefined();
  });

  it('should return error message for field', () => {
    const errors: FieldErrors = {
      email: { type: 'required', message: 'Email is required' },
    };
    expect(getFieldErrorMessage(errors, 'email')).toBe('Email is required');
  });

  it('should handle nested field paths', () => {
    const errors: FieldErrors = {
      address: {
        street: { type: 'required', message: 'Street is required' },
      } as unknown as FieldErrors[string],
    };
    expect(getFieldErrorMessage(errors, 'address.street')).toBe('Street is required');
  });

  it('should return undefined for non-string message', () => {
    const errors: FieldErrors = {
      email: { type: 'required', message: 123 as unknown as string },
    };
    expect(getFieldErrorMessage(errors, 'email')).toBeUndefined();
  });
});

describe('cleanFormData', () => {
  it('should remove empty strings', () => {
    const data = { name: 'John', email: '', age: 30 };
    const cleaned = cleanFormData(data);
    expect(cleaned).toEqual({ name: 'John', age: 30 });
  });

  it('should remove null and undefined values', () => {
    const data = { name: 'John', email: null, age: undefined, active: true };
    const cleaned = cleanFormData(data as Record<string, unknown>);
    expect(cleaned).toEqual({ name: 'John', active: true });
  });

  it('should keep zero and false values', () => {
    const data = { count: 0, active: false, name: 'Test' };
    const cleaned = cleanFormData(data);
    expect(cleaned).toEqual({ count: 0, active: false, name: 'Test' });
  });
});

describe('flattenFormData', () => {
  it('should convert simple data to FormData', () => {
    const data = { name: 'John', age: 30 };
    const formData = flattenFormData(data);
    expect(formData.get('name')).toBe('John');
    expect(formData.get('age')).toBe('30');
  });

  it('should skip null and undefined values', () => {
    const data = { name: 'John', email: null, phone: undefined };
    const formData = flattenFormData(data);
    expect(formData.get('name')).toBe('John');
    expect(formData.get('email')).toBeNull();
    expect(formData.get('phone')).toBeNull();
  });

  it('should handle Date values', () => {
    const date = new Date('2024-01-15T12:00:00Z');
    const data = { createdAt: date };
    const formData = flattenFormData(data);
    expect(formData.get('createdAt')).toBe(date.toISOString());
  });

  it('should handle arrays', () => {
    const data = { tags: ['a', 'b', 'c'] };
    const formData = flattenFormData(data);
    expect(formData.get('tags[0]')).toBe('a');
    expect(formData.get('tags[1]')).toBe('b');
    expect(formData.get('tags[2]')).toBe('c');
  });

  it('should handle nested objects', () => {
    const data = { address: { street: '123 Main St', city: 'NYC' } };
    const formData = flattenFormData(data);
    expect(formData.get('address[street]')).toBe('123 Main St');
    expect(formData.get('address[city]')).toBe('NYC');
  });

  it('should handle File objects', () => {
    const file = new File(['content'], 'test.txt', { type: 'text/plain' });
    const data = { document: file };
    const formData = flattenFormData(data);
    expect(formData.get('document')).toBe(file);
  });
});

describe('mergeWithDefaults', () => {
  it('should return defaults when data is null', () => {
    const defaults = { name: '', email: '', age: 0 };
    expect(mergeWithDefaults(defaults, null)).toEqual(defaults);
  });

  it('should return defaults when data is undefined', () => {
    const defaults = { name: '', email: '', age: 0 };
    expect(mergeWithDefaults(defaults, undefined)).toEqual(defaults);
  });

  it('should merge data with defaults', () => {
    const defaults = { name: '', email: '', age: 0 };
    const data = { name: 'John', age: 30 };
    expect(mergeWithDefaults(defaults, data)).toEqual({
      name: 'John',
      email: '',
      age: 30,
    });
  });

  it('should not override with null or undefined', () => {
    const defaults = { name: 'Default', email: 'default@test.com' };
    const data = { name: null, email: undefined };
    expect(mergeWithDefaults(defaults, data as Partial<typeof defaults>)).toEqual(defaults);
  });
});

describe('getDirtyFields', () => {
  it('should return empty object when no fields are dirty', () => {
    const data = { name: 'John', email: 'john@test.com' };
    const dirtyFields = {};
    expect(getDirtyFields(data, dirtyFields)).toEqual({});
  });

  it('should return only dirty fields', () => {
    const data = { name: 'John', email: 'john@test.com', age: 30 };
    const dirtyFields = { name: true, email: false };
    expect(getDirtyFields(data, dirtyFields)).toEqual({ name: 'John' });
  });

  it('should handle all fields dirty', () => {
    const data = { name: 'John', email: 'john@test.com' };
    const dirtyFields = { name: true, email: true };
    expect(getDirtyFields(data, dirtyFields)).toEqual(data);
  });
});
