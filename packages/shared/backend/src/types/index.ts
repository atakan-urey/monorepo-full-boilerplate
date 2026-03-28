/**
 * Pagination parameters
 * @deprecated Use PaginationRequest from @boilerplate/types/api for new code
 */
export interface PaginationParams {
  page: number;
  limit: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

/**
 * Pagination result
 * @deprecated Use PaginatedResponse from @boilerplate/types/api for new code
 */
export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

/**
 * Base entity interface (uses Date objects for server-side)
 * @deprecated Use BaseEntity from @boilerplate/types/common (uses ISO strings) or the TypeORM class
 */
export interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Soft delete entity interface
 */
export interface SoftDeleteEntity extends BaseEntity {
  deletedAt: Date | null;
}

/**
 * Find options interface
 */
export interface FindOptions<T> {
  where?: Partial<T>;
  select?: (keyof T)[];
  relations?: string[];
  order?: Partial<Record<keyof T, 'ASC' | 'DESC'>>;
  skip?: number;
  take?: number;
  withDeleted?: boolean;
}

/**
 * API Response wrapper
 * @deprecated Use ApiResponse from @boilerplate/types/api for new code
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    message: string;
    statusCode: number;
    details?: Record<string, unknown>;
  };
}

/**
 * Service response
 */
export type ServiceResponse<T> = Promise<T>;

/**
 * Event payload
 */
export interface EventPayload<T = unknown> {
  type: string;
  data: T;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

/**
 * Cache options
 */
export interface CacheOptions {
  ttl?: number; // Time to live in seconds
  prefix?: string;
}

/**
 * Job options
 */
export interface JobOptions {
  delay?: number;
  attempts?: number;
  backoff?: {
    type: 'fixed' | 'exponential';
    delay: number;
  };
  priority?: number;
}

/**
 * File upload result
 * @deprecated Use FileUploadResponse from @boilerplate/types/api for new code
 */
export interface FileUploadResult {
  url: string;
  key: string;
  size: number;
  mimetype: string;
  originalName: string;
}
