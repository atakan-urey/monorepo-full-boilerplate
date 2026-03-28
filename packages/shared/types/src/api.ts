/**
 * Standard API Response
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: ApiError;
}

/**
 * API Error structure
 * Note: stack is intentionally omitted for security - use SafeApiError for client responses
 */
export interface ApiError {
  message: string;
  statusCode: number;
  status: string;
  details?: Record<string, unknown>;
}

/**
 * Pagination request parameters
 */
export interface PaginationRequest {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
  search?: string;
}

/**
 * Pagination response metadata
 */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

/**
 * Paginated API Response
 */
export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: PaginationMeta;
}

/**
 * HTTP Methods
 */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/**
 * Request headers
 */
export interface RequestHeaders {
  Authorization?: string;
  'Content-Type'?: string;
  'Accept-Language'?: string;
  'X-Request-ID'?: string;
}

/**
 * WebSocket event
 */
export interface SocketEvent<T = unknown> {
  type: string;
  payload: T;
  timestamp: string;
  room?: string;
}

/**
 * File upload request
 */
export interface FileUploadRequest {
  file: File | Blob;
  folder?: string;
  isPublic?: boolean;
}

/**
 * File upload response
 */
export interface FileUploadResponse {
  url: string;
  key: string;
  size: number;
  mimetype: string;
  originalName: string;
}

/**
 * Cursor-based pagination metadata
 */
export interface CursorPaginationMeta {
  nextCursor: string | null;
  hasMore: boolean;
}

/**
 * Cursor-based paginated API response
 */
export interface CursorPaginatedApiResponse<T> extends ApiResponse<T[]> {
  cursor: CursorPaginationMeta;
}
