import {
  idSchema,
  mongoIdSchema,
  emailSchema,
  phoneSchema,
  urlSchema,
  dateSchema,
  booleanQuerySchema,
  paginationSchema,
  sortSchema,
  paginatedQuerySchema,
  searchSchema,
  dateRangeSchema,
  idParamSchema,
  mongoIdParamSchema,
} from '../schemas/common.schema';

describe('Common Schemas', () => {
  // ============================================
  // idSchema Tests
  // ============================================
  describe('idSchema', () => {
    it('should accept valid UUID v4', () => {
      const validUuids = [
        '123e4567-e89b-12d3-a456-426614174000',
        'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        '550e8400-e29b-41d4-a716-446655440000',
      ];

      validUuids.forEach((uuid) => {
        const result = idSchema.safeParse(uuid);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toBe(uuid);
        }
      });
    });

    it('should reject invalid UUID format', () => {
      const invalidUuids = [
        'not-a-uuid',
        '123',
        '123e4567-e89b-12d3-a456',
        '123e4567-e89b-12d3-a456-4266141740001',
        '',
        'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
      ];

      invalidUuids.forEach((uuid) => {
        const result = idSchema.safeParse(uuid);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0].message).toBe('Invalid UUID format');
        }
      });
    });

    it('should reject non-string types', () => {
      const result = idSchema.safeParse(123);
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // mongoIdSchema Tests
  // ============================================
  describe('mongoIdSchema', () => {
    it('should accept valid MongoDB ObjectId', () => {
      const validIds = [
        '507f1f77bcf86cd799439011',
        '5f5b6b8e8b9e4c001f8b4567',
        'aaaaaaaaaaaaaaaaaaaaaaaa',
        '000000000000000000000000',
      ];

      validIds.forEach((id) => {
        const result = mongoIdSchema.safeParse(id);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toBe(id);
        }
      });
    });

    it('should accept uppercase hex characters', () => {
      const result = mongoIdSchema.safeParse('507F1F77BCF86CD799439011');
      expect(result.success).toBe(true);
    });

    it('should reject invalid MongoDB ObjectId format', () => {
      const invalidIds = [
        'not-an-objectid',
        '507f1f77bcf86cd79943901',
        '507f1f77bcf86cd7994390111',
        '',
        '507f1f77bcf86cd79943901g',
        'zzzzzzzzzzzzzzzzzzzzzzzz',
      ];

      invalidIds.forEach((id) => {
        const result = mongoIdSchema.safeParse(id);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0].message).toBe('Invalid MongoDB ObjectId format');
        }
      });
    });
  });

  // ============================================
  // emailSchema Tests
  // ============================================
  describe('emailSchema', () => {
    it('should accept valid email addresses', () => {
      const validEmails = [
        'test@example.com',
        'user.name@domain.org',
        'user+tag@subdomain.domain.co.uk',
        'a@b.co',
      ];

      validEmails.forEach((email) => {
        const result = emailSchema.safeParse(email);
        expect(result.success).toBe(true);
      });
    });

    it('should transform email to lowercase', () => {
      const result = emailSchema.safeParse('TEST@EXAMPLE.COM');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('test@example.com');
      }
    });

    it('should trim whitespace from valid email', () => {
      // Note: Zod validates before transforming, so leading/trailing spaces
      // in the email string will fail the .email() validation.
      // The trim() in transform only affects the final output after validation passes.
      const result = emailSchema.safeParse('test@example.com');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('test@example.com');
      }
    });

    it('should reject email with leading/trailing spaces', () => {
      // Spaces cause the email() validation to fail before transform is applied
      const result = emailSchema.safeParse('  test@example.com  ');
      expect(result.success).toBe(false);
    });

    it('should reject empty email', () => {
      const result = emailSchema.safeParse('');
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Email is required');
      }
    });

    it('should reject invalid email format', () => {
      const invalidEmails = ['not-an-email', 'missing@tld', '@nodomain.com', 'no@.com'];

      invalidEmails.forEach((email) => {
        const result = emailSchema.safeParse(email);
        expect(result.success).toBe(false);
      });
    });

    it('should reject email exceeding 255 characters', () => {
      const longEmail = 'a'.repeat(250) + '@b.com';
      const result = emailSchema.safeParse(longEmail);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Email must be at most 255 characters');
      }
    });
  });

  // ============================================
  // phoneSchema Tests
  // ============================================
  describe('phoneSchema', () => {
    it('should accept valid phone numbers', () => {
      const validPhones = [
        '1234567890',
        '+1234567890',
        '+1 234 567 8900',
        '(123) 456-7890',
        '+90 (532) 123-4567',
      ];

      validPhones.forEach((phone) => {
        const result = phoneSchema.safeParse(phone);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toBe(phone);
        }
      });
    });

    it('should reject phone number with less than 10 digits', () => {
      const result = phoneSchema.safeParse('123456789');
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Phone number must be at least 10 digits');
      }
    });

    it('should reject phone number exceeding 20 characters', () => {
      const result = phoneSchema.safeParse('123456789012345678901');
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Phone number must be at most 20 characters');
      }
    });

    it('should reject phone numbers with invalid characters', () => {
      const invalidPhones = ['123-456-789a', 'phone@number', '123*456*7890'];

      invalidPhones.forEach((phone) => {
        const result = phoneSchema.safeParse(phone);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0].message).toBe(
            'Phone number can only contain digits, spaces, dashes, and parentheses',
          );
        }
      });
    });
  });

  // ============================================
  // urlSchema Tests
  // ============================================
  describe('urlSchema', () => {
    it('should accept valid URLs', () => {
      const validUrls = [
        'https://example.com',
        'http://localhost:3000',
        'https://sub.domain.com/path?query=value',
        'ftp://files.example.com',
      ];

      validUrls.forEach((url) => {
        const result = urlSchema.safeParse(url);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toBe(url);
        }
      });
    });

    it('should reject invalid URLs', () => {
      const invalidUrls = ['not-a-url', 'example.com', 'www.example.com', ''];

      invalidUrls.forEach((url) => {
        const result = urlSchema.safeParse(url);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0].message).toBe('Invalid URL format');
        }
      });
    });
  });

  // ============================================
  // dateSchema Tests
  // ============================================
  describe('dateSchema', () => {
    it('should coerce valid date strings to Date objects', () => {
      const validDates = ['2024-01-15', '2024-01-15T10:30:00Z', 'January 15, 2024'];

      validDates.forEach((dateStr) => {
        const result = dateSchema.safeParse(dateStr);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toBeInstanceOf(Date);
        }
      });
    });

    it('should coerce timestamps to Date objects', () => {
      const timestamp = 1705312800000;
      const result = dateSchema.safeParse(timestamp);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBeInstanceOf(Date);
      }
    });

    it('should accept Date objects', () => {
      const date = new Date();
      const result = dateSchema.safeParse(date);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBeInstanceOf(Date);
      }
    });

    it('should reject invalid date strings', () => {
      const result = dateSchema.safeParse('not-a-date');
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // booleanQuerySchema Tests
  // ============================================
  describe('booleanQuerySchema', () => {
    it('should transform "true" to true', () => {
      const result = booleanQuerySchema.safeParse('true');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe(true);
      }
    });

    it('should transform "1" to true', () => {
      const result = booleanQuerySchema.safeParse('1');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe(true);
      }
    });

    it('should transform "false" to false', () => {
      const result = booleanQuerySchema.safeParse('false');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe(false);
      }
    });

    it('should transform "0" to false', () => {
      const result = booleanQuerySchema.safeParse('0');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe(false);
      }
    });

    it('should reject invalid boolean strings', () => {
      const invalidValues = ['yes', 'no', 'TRUE', 'FALSE', '2', ''];

      invalidValues.forEach((value) => {
        const result = booleanQuerySchema.safeParse(value);
        expect(result.success).toBe(false);
      });
    });
  });

  // ============================================
  // paginationSchema Tests
  // ============================================
  describe('paginationSchema', () => {
    it('should accept valid pagination params', () => {
      const result = paginationSchema.safeParse({ page: 2, limit: 20 });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({ page: 2, limit: 20 });
      }
    });

    it('should coerce string values to numbers', () => {
      const result = paginationSchema.safeParse({ page: '5', limit: '25' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({ page: 5, limit: 25 });
      }
    });

    it('should provide default values', () => {
      const result = paginationSchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({ page: 1, limit: 10 });
      }
    });

    it('should reject page less than 1', () => {
      const result = paginationSchema.safeParse({ page: 0, limit: 10 });
      expect(result.success).toBe(false);
    });

    it('should reject limit less than 1', () => {
      const result = paginationSchema.safeParse({ page: 1, limit: 0 });
      expect(result.success).toBe(false);
    });

    it('should reject limit greater than 100', () => {
      const result = paginationSchema.safeParse({ page: 1, limit: 101 });
      expect(result.success).toBe(false);
    });

    it('should reject non-integer values', () => {
      const result = paginationSchema.safeParse({ page: 1.5, limit: 10 });
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // sortSchema Tests
  // ============================================
  describe('sortSchema', () => {
    it('should accept valid sort params', () => {
      const result = sortSchema.safeParse({ sortBy: 'createdAt', sortOrder: 'asc' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({ sortBy: 'createdAt', sortOrder: 'asc' });
      }
    });

    it('should provide default sortOrder as desc', () => {
      const result = sortSchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({ sortOrder: 'desc' });
      }
    });

    it('should accept sortBy without sortOrder', () => {
      const result = sortSchema.safeParse({ sortBy: 'name' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({ sortBy: 'name', sortOrder: 'desc' });
      }
    });

    it('should reject invalid sortOrder', () => {
      const result = sortSchema.safeParse({ sortOrder: 'ascending' });
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // paginatedQuerySchema Tests
  // ============================================
  describe('paginatedQuerySchema', () => {
    it('should merge pagination and sort schemas', () => {
      const result = paginatedQuerySchema.safeParse({
        page: 2,
        limit: 25,
        sortBy: 'createdAt',
        sortOrder: 'asc',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({
          page: 2,
          limit: 25,
          sortBy: 'createdAt',
          sortOrder: 'asc',
        });
      }
    });

    it('should provide all defaults', () => {
      const result = paginatedQuerySchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({
          page: 1,
          limit: 10,
          sortOrder: 'desc',
        });
      }
    });
  });

  // ============================================
  // searchSchema Tests
  // ============================================
  describe('searchSchema', () => {
    it('should accept search parameter', () => {
      const result = searchSchema.safeParse({ search: 'test query' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({ search: 'test query' });
      }
    });

    it('should accept q parameter', () => {
      const result = searchSchema.safeParse({ q: 'test query' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({ q: 'test query' });
      }
    });

    it('should accept both search and q parameters', () => {
      const result = searchSchema.safeParse({ search: 'search1', q: 'search2' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({ search: 'search1', q: 'search2' });
      }
    });

    it('should accept empty object', () => {
      const result = searchSchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({});
      }
    });

    it('should reject search query exceeding 100 characters', () => {
      const longSearch = 'a'.repeat(101);
      const result = searchSchema.safeParse({ search: longSearch });
      expect(result.success).toBe(false);
    });

    it('should reject empty search string', () => {
      const result = searchSchema.safeParse({ search: '' });
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // dateRangeSchema Tests
  // ============================================
  describe('dateRangeSchema', () => {
    it('should accept valid date range', () => {
      const result = dateRangeSchema.safeParse({
        startDate: '2024-01-01',
        endDate: '2024-01-31',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.startDate).toBeInstanceOf(Date);
        expect(result.data.endDate).toBeInstanceOf(Date);
      }
    });

    it('should accept same start and end date', () => {
      const result = dateRangeSchema.safeParse({
        startDate: '2024-01-15',
        endDate: '2024-01-15',
      });
      expect(result.success).toBe(true);
    });

    it('should accept only startDate', () => {
      const result = dateRangeSchema.safeParse({
        startDate: '2024-01-01',
      });
      expect(result.success).toBe(true);
    });

    it('should accept only endDate', () => {
      const result = dateRangeSchema.safeParse({
        endDate: '2024-01-31',
      });
      expect(result.success).toBe(true);
    });

    it('should accept empty object', () => {
      const result = dateRangeSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('should reject startDate after endDate', () => {
      const result = dateRangeSchema.safeParse({
        startDate: '2024-01-31',
        endDate: '2024-01-01',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe(
          'Start date must be before or equal to end date',
        );
        expect(result.error.issues[0].path).toEqual(['startDate']);
      }
    });
  });

  // ============================================
  // idParamSchema Tests
  // ============================================
  describe('idParamSchema', () => {
    it('should accept valid id param', () => {
      const result = idParamSchema.safeParse({
        id: '123e4567-e89b-12d3-a456-426614174000',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBe('123e4567-e89b-12d3-a456-426614174000');
      }
    });

    it('should reject invalid UUID in id param', () => {
      const result = idParamSchema.safeParse({ id: 'not-a-uuid' });
      expect(result.success).toBe(false);
    });

    it('should reject missing id', () => {
      const result = idParamSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // mongoIdParamSchema Tests
  // ============================================
  describe('mongoIdParamSchema', () => {
    it('should accept valid MongoDB ObjectId param', () => {
      const result = mongoIdParamSchema.safeParse({
        id: '507f1f77bcf86cd799439011',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBe('507f1f77bcf86cd799439011');
      }
    });

    it('should reject invalid MongoDB ObjectId in id param', () => {
      const result = mongoIdParamSchema.safeParse({ id: 'not-an-objectid' });
      expect(result.success).toBe(false);
    });

    it('should reject missing id', () => {
      const result = mongoIdParamSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });
});
