import { z } from 'zod';

// ============================================
// Common Field Schemas
// ============================================

export const idSchema = z.string().uuid('Invalid UUID format');

export const mongoIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid MongoDB ObjectId format');

export const emailSchema = z
  .string()
  .min(1, 'Email is required')
  .email('Invalid email format')
  .max(255, 'Email must be at most 255 characters')
  .transform((val) => val.toLowerCase().trim());

export const phoneSchema = z
  .string()
  .min(10, 'Phone number must be at least 10 digits')
  .max(20, 'Phone number must be at most 20 characters')
  .regex(
    /^\+?[\d\s\-()]+$/,
    'Phone number can only contain digits, spaces, dashes, and parentheses',
  );

export const urlSchema = z.string().url('Invalid URL format');

export const dateSchema = z.coerce.date();

export const booleanQuerySchema = z
  .enum(['true', 'false', '1', '0'])
  .transform((val) => val === 'true' || val === '1');

// ============================================
// Pagination Schemas
// ============================================

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const sortSchema = z.object({
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const paginatedQuerySchema = paginationSchema.merge(sortSchema);

// ============================================
// Search & Filter Schemas
// ============================================

export const searchSchema = z.object({
  search: z.string().min(1).max(100).optional(),
  q: z.string().min(1).max(100).optional(),
});

export const dateRangeSchema = z
  .object({
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return data.startDate <= data.endDate;
      }
      return true;
    },
    {
      message: 'Start date must be before or equal to end date',
      path: ['startDate'],
    },
  );

// ============================================
// ID Param Schemas
// ============================================

export const idParamSchema = z.object({
  id: idSchema,
});

export const mongoIdParamSchema = z.object({
  id: mongoIdSchema,
});

// ============================================
// Type Exports
// ============================================

export type IdParam = z.infer<typeof idParamSchema>;
export type MongoIdParam = z.infer<typeof mongoIdParamSchema>;
export type PaginationParams = z.infer<typeof paginationSchema>;
export type SortParams = z.infer<typeof sortSchema>;
export type PaginatedQueryParams = z.infer<typeof paginatedQuerySchema>;
export type SearchParams = z.infer<typeof searchSchema>;
export type DateRangeParams = z.infer<typeof dateRangeSchema>;
