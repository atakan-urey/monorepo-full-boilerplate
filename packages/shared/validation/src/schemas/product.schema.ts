import { z } from 'zod';
import { paginationSchema, sortSchema, searchSchema } from './common.schema';

// ============================================
// Product Enums
// ============================================

export const productStatusEnum = z.enum(['draft', 'active', 'archived']);

// ============================================
// Create / Update Schemas
// ============================================

export const createProductSchema = z.object({
  name: z
    .string()
    .min(1, 'Product name is required')
    .max(200, 'Product name must be at most 200 characters'),
  description: z.string().max(2000, 'Description must be at most 2000 characters').optional(),
  price: z.number().min(0, 'Price must be a positive number'),
  stock: z
    .number()
    .int('Stock must be an integer')
    .min(0, 'Stock must be a positive number')
    .default(0),
  status: productStatusEnum.default('draft'),
});

export const updateProductSchema = createProductSchema.partial();

// ============================================
// Query Schema
// ============================================

export const productQuerySchema = paginationSchema.merge(sortSchema).merge(searchSchema).extend({
  status: productStatusEnum.optional(),
});

// ============================================
// Type Exports
// ============================================

export type ProductStatus = z.infer<typeof productStatusEnum>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductQueryInput = z.infer<typeof productQuerySchema>;
