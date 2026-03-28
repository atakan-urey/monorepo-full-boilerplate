import { z } from 'zod';
import {
  emailSchema,
  phoneSchema,
  idSchema,
  paginatedQuerySchema,
  searchSchema,
} from './common.schema';

// ============================================
// User Enums (mirrored from @boilerplate/types)
// ============================================

export const userRoleEnum = z.enum(['user', 'admin', 'moderator', 'guest']);
export const userStatusEnum = z.enum(['active', 'inactive', 'pending', 'suspended', 'deleted']);

// ============================================
// Create User Schema
// ============================================

export const createUserSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters'),
  firstName: z
    .string()
    .min(1, 'First name is required')
    .max(100, 'First name must be at most 100 characters')
    .trim(),
  lastName: z
    .string()
    .min(1, 'Last name is required')
    .max(100, 'Last name must be at most 100 characters')
    .trim(),
  phone: phoneSchema.optional(),
  role: userRoleEnum.default('user'),
  status: userStatusEnum.default('pending'),
  avatarUrl: z.string().url('Invalid avatar URL').optional(),
  metadata: z.record(z.unknown()).optional(),
});

// ============================================
// Update User Schema
// ============================================

export const updateUserSchema = z.object({
  firstName: z
    .string()
    .min(1, 'First name is required')
    .max(100, 'First name must be at most 100 characters')
    .trim()
    .optional(),
  lastName: z
    .string()
    .min(1, 'Last name is required')
    .max(100, 'Last name must be at most 100 characters')
    .trim()
    .optional(),
  phone: phoneSchema.optional().nullable(),
  avatarUrl: z.string().url('Invalid avatar URL').optional().nullable(),
  metadata: z.record(z.unknown()).optional(),
});

// ============================================
// Admin Update User Schema
// ============================================

export const adminUpdateUserSchema = updateUserSchema.extend({
  email: emailSchema.optional(),
  role: userRoleEnum.optional(),
  status: userStatusEnum.optional(),
  isEmailVerified: z.boolean().optional(),
});

// ============================================
// User Profile Schema
// ============================================

export const userProfileSchema = z.object({
  bio: z.string().max(500, 'Bio must be at most 500 characters').optional(),
  website: z.string().url('Invalid website URL').optional(),
  location: z.string().max(100, 'Location must be at most 100 characters').optional(),
  dateOfBirth: z.coerce.date().optional(),
  preferences: z
    .object({
      language: z.string().default('en'),
      timezone: z.string().default('UTC'),
      theme: z.enum(['light', 'dark', 'system']).default('system'),
      emailNotifications: z.boolean().default(true),
      pushNotifications: z.boolean().default(true),
    })
    .optional(),
});

// ============================================
// User Query Schemas
// ============================================

export const userListQuerySchema = paginatedQuerySchema.merge(searchSchema).extend({
  role: userRoleEnum.optional(),
  status: userStatusEnum.optional(),
  isEmailVerified: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
});

export const userByIdSchema = z.object({
  id: idSchema,
});

// ============================================
// User Avatar Schema
// ============================================

export const updateAvatarSchema = z.object({
  avatarUrl: z.string().url('Invalid avatar URL'),
});

// ============================================
// Bulk User Operations
// ============================================

export const bulkUserStatusSchema = z.object({
  userIds: z.array(idSchema).min(1, 'At least one user ID is required').max(100),
  status: userStatusEnum,
});

export const bulkUserDeleteSchema = z.object({
  userIds: z.array(idSchema).min(1, 'At least one user ID is required').max(100),
  permanent: z.boolean().default(false),
});

// ============================================
// User Search Schema
// ============================================

export const userSearchSchema = z.object({
  query: z.string().min(2, 'Search query must be at least 2 characters'),
  fields: z
    .array(z.enum(['email', 'firstName', 'lastName', 'phone']))
    .default(['email', 'firstName', 'lastName']),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

// ============================================
// Type Exports
// ============================================

export type UserRole = z.infer<typeof userRoleEnum>;
export type UserStatus = z.infer<typeof userStatusEnum>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type AdminUpdateUserInput = z.infer<typeof adminUpdateUserSchema>;
export type UserProfileInput = z.infer<typeof userProfileSchema>;
export type UserListQuery = z.infer<typeof userListQuerySchema>;
export type UserByIdParams = z.infer<typeof userByIdSchema>;
export type UpdateAvatarInput = z.infer<typeof updateAvatarSchema>;
export type BulkUserStatusInput = z.infer<typeof bulkUserStatusSchema>;
export type BulkUserDeleteInput = z.infer<typeof bulkUserDeleteSchema>;
export type UserSearchInput = z.infer<typeof userSearchSchema>;
