import {
  userRoleEnum,
  userStatusEnum,
  createUserSchema,
  updateUserSchema,
  adminUpdateUserSchema,
  userProfileSchema,
  userListQuerySchema,
  userByIdSchema,
  updateAvatarSchema,
  bulkUserStatusSchema,
  bulkUserDeleteSchema,
  userSearchSchema,
} from '../schemas/user.schema';

describe('User Schemas', () => {
  // ============================================
  // userRoleEnum Tests
  // ============================================
  describe('userRoleEnum', () => {
    it('should accept valid roles', () => {
      const validRoles = ['user', 'admin', 'moderator', 'guest'];

      validRoles.forEach((role) => {
        const result = userRoleEnum.safeParse(role);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toBe(role);
        }
      });
    });

    it('should reject invalid role', () => {
      const result = userRoleEnum.safeParse('superuser');
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // userStatusEnum Tests
  // ============================================
  describe('userStatusEnum', () => {
    it('should accept valid statuses', () => {
      const validStatuses = ['active', 'inactive', 'pending', 'suspended', 'deleted'];

      validStatuses.forEach((status) => {
        const result = userStatusEnum.safeParse(status);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toBe(status);
        }
      });
    });

    it('should reject invalid status', () => {
      const result = userStatusEnum.safeParse('banned');
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // createUserSchema Tests
  // ============================================
  describe('createUserSchema', () => {
    const validUserData = {
      email: 'test@example.com',
      password: 'password123',
      firstName: 'John',
      lastName: 'Doe',
    };

    it('should accept valid user data with defaults', () => {
      const result = createUserSchema.safeParse(validUserData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('test@example.com');
        expect(result.data.firstName).toBe('John');
        expect(result.data.lastName).toBe('Doe');
        expect(result.data.role).toBe('user');
        expect(result.data.status).toBe('pending');
      }
    });

    it('should accept user data with all fields', () => {
      const fullUserData = {
        ...validUserData,
        phone: '+1234567890',
        role: 'admin' as const,
        status: 'active' as const,
        avatarUrl: 'https://example.com/avatar.jpg',
        metadata: { customField: 'value' },
      };

      const result = createUserSchema.safeParse(fullUserData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.phone).toBe('+1234567890');
        expect(result.data.role).toBe('admin');
        expect(result.data.status).toBe('active');
        expect(result.data.avatarUrl).toBe('https://example.com/avatar.jpg');
        expect(result.data.metadata).toEqual({ customField: 'value' });
      }
    });

    it('should transform email to lowercase', () => {
      const result = createUserSchema.safeParse({
        ...validUserData,
        email: 'TEST@EXAMPLE.COM',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('test@example.com');
      }
    });

    it('should trim firstName and lastName', () => {
      const result = createUserSchema.safeParse({
        ...validUserData,
        firstName: '  John  ',
        lastName: '  Doe  ',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.firstName).toBe('John');
        expect(result.data.lastName).toBe('Doe');
      }
    });

    it('should reject invalid email', () => {
      const result = createUserSchema.safeParse({
        ...validUserData,
        email: 'invalid-email',
      });
      expect(result.success).toBe(false);
    });

    it('should reject short password', () => {
      const result = createUserSchema.safeParse({
        ...validUserData,
        password: 'short',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Password must be at least 8 characters');
      }
    });

    it('should reject password exceeding 128 characters', () => {
      const result = createUserSchema.safeParse({
        ...validUserData,
        password: 'a'.repeat(129),
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Password must be at most 128 characters');
      }
    });

    it('should reject empty firstName', () => {
      const result = createUserSchema.safeParse({
        ...validUserData,
        firstName: '',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('First name is required');
      }
    });

    it('should reject firstName exceeding 100 characters', () => {
      const result = createUserSchema.safeParse({
        ...validUserData,
        firstName: 'a'.repeat(101),
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('First name must be at most 100 characters');
      }
    });

    it('should reject invalid phone format', () => {
      const result = createUserSchema.safeParse({
        ...validUserData,
        phone: 'abc123',
      });
      expect(result.success).toBe(false);
    });

    it('should reject invalid avatarUrl', () => {
      const result = createUserSchema.safeParse({
        ...validUserData,
        avatarUrl: 'not-a-url',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Invalid avatar URL');
      }
    });

    it('should reject invalid role', () => {
      const result = createUserSchema.safeParse({
        ...validUserData,
        role: 'superadmin',
      });
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // updateUserSchema Tests
  // ============================================
  describe('updateUserSchema', () => {
    it('should accept empty object (all fields optional)', () => {
      const result = updateUserSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('should accept partial update', () => {
      const result = updateUserSchema.safeParse({
        firstName: 'Jane',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.firstName).toBe('Jane');
      }
    });

    it('should accept null for nullable fields', () => {
      const result = updateUserSchema.safeParse({
        phone: null,
        avatarUrl: null,
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.phone).toBeNull();
        expect(result.data.avatarUrl).toBeNull();
      }
    });

    it('should accept metadata', () => {
      const result = updateUserSchema.safeParse({
        metadata: { key: 'value', nested: { deep: true } },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.metadata).toEqual({ key: 'value', nested: { deep: true } });
      }
    });

    it('should trim names', () => {
      const result = updateUserSchema.safeParse({
        firstName: '  Jane  ',
        lastName: '  Smith  ',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.firstName).toBe('Jane');
        expect(result.data.lastName).toBe('Smith');
      }
    });

    it('should reject empty firstName when provided', () => {
      const result = updateUserSchema.safeParse({
        firstName: '',
      });
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // adminUpdateUserSchema Tests
  // ============================================
  describe('adminUpdateUserSchema', () => {
    it('should accept admin-only fields', () => {
      const result = adminUpdateUserSchema.safeParse({
        email: 'newemail@example.com',
        role: 'moderator',
        status: 'active',
        isEmailVerified: true,
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('newemail@example.com');
        expect(result.data.role).toBe('moderator');
        expect(result.data.status).toBe('active');
        expect(result.data.isEmailVerified).toBe(true);
      }
    });

    it('should inherit update user fields', () => {
      const result = adminUpdateUserSchema.safeParse({
        firstName: 'Jane',
        lastName: 'Admin',
        role: 'admin',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.firstName).toBe('Jane');
        expect(result.data.lastName).toBe('Admin');
        expect(result.data.role).toBe('admin');
      }
    });

    it('should reject invalid email', () => {
      const result = adminUpdateUserSchema.safeParse({
        email: 'invalid',
      });
      expect(result.success).toBe(false);
    });

    it('should reject invalid role', () => {
      const result = adminUpdateUserSchema.safeParse({
        role: 'superadmin',
      });
      expect(result.success).toBe(false);
    });

    it('should accept empty object', () => {
      const result = adminUpdateUserSchema.safeParse({});
      expect(result.success).toBe(true);
    });
  });

  // ============================================
  // userProfileSchema Tests
  // ============================================
  describe('userProfileSchema', () => {
    it('should accept valid profile data', () => {
      const result = userProfileSchema.safeParse({
        bio: 'A software developer',
        website: 'https://example.com',
        location: 'New York, NY',
        dateOfBirth: '1990-01-15',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.bio).toBe('A software developer');
        expect(result.data.website).toBe('https://example.com');
        expect(result.data.location).toBe('New York, NY');
        expect(result.data.dateOfBirth).toBeInstanceOf(Date);
      }
    });

    it('should accept preferences with defaults', () => {
      const result = userProfileSchema.safeParse({
        preferences: {},
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.preferences?.language).toBe('en');
        expect(result.data.preferences?.timezone).toBe('UTC');
        expect(result.data.preferences?.theme).toBe('system');
        expect(result.data.preferences?.emailNotifications).toBe(true);
        expect(result.data.preferences?.pushNotifications).toBe(true);
      }
    });

    it('should accept custom preferences', () => {
      const result = userProfileSchema.safeParse({
        preferences: {
          language: 'tr',
          timezone: 'Europe/Istanbul',
          theme: 'dark',
          emailNotifications: false,
          pushNotifications: false,
        },
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.preferences?.language).toBe('tr');
        expect(result.data.preferences?.theme).toBe('dark');
      }
    });

    it('should accept empty object', () => {
      const result = userProfileSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('should reject bio exceeding 500 characters', () => {
      const result = userProfileSchema.safeParse({
        bio: 'a'.repeat(501),
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Bio must be at most 500 characters');
      }
    });

    it('should reject invalid website URL', () => {
      const result = userProfileSchema.safeParse({
        website: 'not-a-url',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Invalid website URL');
      }
    });

    it('should reject location exceeding 100 characters', () => {
      const result = userProfileSchema.safeParse({
        location: 'a'.repeat(101),
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Location must be at most 100 characters');
      }
    });

    it('should reject invalid theme', () => {
      const result = userProfileSchema.safeParse({
        preferences: {
          theme: 'blue',
        },
      });
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // userListQuerySchema Tests
  // ============================================
  describe('userListQuerySchema', () => {
    it('should accept valid query params', () => {
      const result = userListQuerySchema.safeParse({
        page: 2,
        limit: 20,
        sortBy: 'createdAt',
        sortOrder: 'asc',
        search: 'john',
        role: 'user',
        status: 'active',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(2);
        expect(result.data.limit).toBe(20);
        expect(result.data.search).toBe('john');
        expect(result.data.role).toBe('user');
        expect(result.data.status).toBe('active');
      }
    });

    it('should provide pagination defaults', () => {
      const result = userListQuerySchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(1);
        expect(result.data.limit).toBe(10);
        expect(result.data.sortOrder).toBe('desc');
      }
    });

    it('should transform isEmailVerified string to boolean', () => {
      const resultTrue = userListQuerySchema.safeParse({
        isEmailVerified: 'true',
      });
      expect(resultTrue.success).toBe(true);
      if (resultTrue.success) {
        expect(resultTrue.data.isEmailVerified).toBe(true);
      }

      const resultFalse = userListQuerySchema.safeParse({
        isEmailVerified: 'false',
      });
      expect(resultFalse.success).toBe(true);
      if (resultFalse.success) {
        expect(resultFalse.data.isEmailVerified).toBe(false);
      }
    });

    it('should accept q parameter from searchSchema', () => {
      const result = userListQuerySchema.safeParse({
        q: 'search term',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.q).toBe('search term');
      }
    });

    it('should reject invalid role', () => {
      const result = userListQuerySchema.safeParse({
        role: 'superuser',
      });
      expect(result.success).toBe(false);
    });

    it('should reject invalid isEmailVerified value', () => {
      const result = userListQuerySchema.safeParse({
        isEmailVerified: 'yes',
      });
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // userByIdSchema Tests
  // ============================================
  describe('userByIdSchema', () => {
    it('should accept valid UUID', () => {
      const result = userByIdSchema.safeParse({
        id: '123e4567-e89b-12d3-a456-426614174000',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBe('123e4567-e89b-12d3-a456-426614174000');
      }
    });

    it('should reject invalid UUID', () => {
      const result = userByIdSchema.safeParse({
        id: 'not-a-uuid',
      });
      expect(result.success).toBe(false);
    });

    it('should reject missing id', () => {
      const result = userByIdSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // updateAvatarSchema Tests
  // ============================================
  describe('updateAvatarSchema', () => {
    it('should accept valid avatar URL', () => {
      const result = updateAvatarSchema.safeParse({
        avatarUrl: 'https://example.com/avatar.jpg',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.avatarUrl).toBe('https://example.com/avatar.jpg');
      }
    });

    it('should reject invalid URL', () => {
      const result = updateAvatarSchema.safeParse({
        avatarUrl: 'not-a-url',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Invalid avatar URL');
      }
    });

    it('should reject missing avatarUrl', () => {
      const result = updateAvatarSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // bulkUserStatusSchema Tests
  // ============================================
  describe('bulkUserStatusSchema', () => {
    it('should accept valid bulk status update', () => {
      const result = bulkUserStatusSchema.safeParse({
        userIds: ['123e4567-e89b-12d3-a456-426614174000', '123e4567-e89b-12d3-a456-426614174001'],
        status: 'active',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.userIds.length).toBe(2);
        expect(result.data.status).toBe('active');
      }
    });

    it('should reject empty userIds array', () => {
      const result = bulkUserStatusSchema.safeParse({
        userIds: [],
        status: 'active',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('At least one user ID is required');
      }
    });

    it('should reject more than 100 userIds', () => {
      const manyIds = Array.from(
        { length: 101 },
        (_, i) => `123e4567-e89b-12d3-a456-42661417${String(i).padStart(4, '0')}`,
      );
      const result = bulkUserStatusSchema.safeParse({
        userIds: manyIds,
        status: 'active',
      });
      expect(result.success).toBe(false);
    });

    it('should reject invalid UUID in userIds', () => {
      const result = bulkUserStatusSchema.safeParse({
        userIds: ['invalid-uuid'],
        status: 'active',
      });
      expect(result.success).toBe(false);
    });

    it('should reject invalid status', () => {
      const result = bulkUserStatusSchema.safeParse({
        userIds: ['123e4567-e89b-12d3-a456-426614174000'],
        status: 'banned',
      });
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // bulkUserDeleteSchema Tests
  // ============================================
  describe('bulkUserDeleteSchema', () => {
    it('should accept valid bulk delete with default permanent', () => {
      const result = bulkUserDeleteSchema.safeParse({
        userIds: ['123e4567-e89b-12d3-a456-426614174000'],
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.userIds.length).toBe(1);
        expect(result.data.permanent).toBe(false);
      }
    });

    it('should accept permanent delete', () => {
      const result = bulkUserDeleteSchema.safeParse({
        userIds: ['123e4567-e89b-12d3-a456-426614174000'],
        permanent: true,
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.permanent).toBe(true);
      }
    });

    it('should reject empty userIds array', () => {
      const result = bulkUserDeleteSchema.safeParse({
        userIds: [],
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('At least one user ID is required');
      }
    });

    it('should reject more than 100 userIds', () => {
      const manyIds = Array.from(
        { length: 101 },
        (_, i) => `123e4567-e89b-12d3-a456-42661417${String(i).padStart(4, '0')}`,
      );
      const result = bulkUserDeleteSchema.safeParse({
        userIds: manyIds,
      });
      expect(result.success).toBe(false);
    });
  });

  // ============================================
  // userSearchSchema Tests
  // ============================================
  describe('userSearchSchema', () => {
    it('should accept valid search with defaults', () => {
      const result = userSearchSchema.safeParse({
        query: 'john',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.query).toBe('john');
        expect(result.data.fields).toEqual(['email', 'firstName', 'lastName']);
        expect(result.data.limit).toBe(10);
      }
    });

    it('should accept custom fields', () => {
      const result = userSearchSchema.safeParse({
        query: 'john',
        fields: ['email', 'phone'],
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.fields).toEqual(['email', 'phone']);
      }
    });

    it('should accept custom limit', () => {
      const result = userSearchSchema.safeParse({
        query: 'john',
        limit: 25,
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.limit).toBe(25);
      }
    });

    it('should coerce limit from string', () => {
      const result = userSearchSchema.safeParse({
        query: 'john',
        limit: '30',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.limit).toBe(30);
      }
    });

    it('should reject query less than 2 characters', () => {
      const result = userSearchSchema.safeParse({
        query: 'j',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const messages = result.error.issues.map((i) => i.message);
        expect(messages).toContain('Search query must be at least 2 characters');
      }
    });

    it('should reject invalid field names', () => {
      const result = userSearchSchema.safeParse({
        query: 'john',
        fields: ['email', 'invalidField'],
      });
      expect(result.success).toBe(false);
    });

    it('should reject limit exceeding 50', () => {
      const result = userSearchSchema.safeParse({
        query: 'john',
        limit: 51,
      });
      expect(result.success).toBe(false);
    });

    it('should reject limit less than 1', () => {
      const result = userSearchSchema.safeParse({
        query: 'john',
        limit: 0,
      });
      expect(result.success).toBe(false);
    });
  });
});
