/**
 * Generic ID type
 */
export type ID = string;

/**
 * Timestamp fields
 */
export interface Timestamps {
  createdAt: string;
  updatedAt: string;
}

/**
 * Soft delete timestamp
 */
export interface SoftDelete extends Timestamps {
  deletedAt: string | null;
}

/**
 * Base entity with ID and timestamps
 */
export interface BaseEntity extends Timestamps {
  id: ID;
}

/**
 * Entity with soft delete
 */
export interface SoftDeleteEntity extends BaseEntity, SoftDelete {}

/**
 * Sort direction
 */
export type SortDirection = 'asc' | 'desc';

/**
 * Generic filter
 */
export interface Filter<T> {
  field: keyof T;
  operator: 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'nin' | 'like' | 'between';
  value: unknown;
}

/**
 * Query options
 */
export interface QueryOptions<T> {
  filters?: Filter<T>[];
  sort?: {
    field: keyof T;
    direction: SortDirection;
  };
  pagination?: {
    page: number;
    limit: number;
  };
  includes?: string[];
}

/**
 * Select option (for dropdowns)
 */
export interface SelectOption<T = string> {
  label: string;
  value: T;
  disabled?: boolean;
}

/**
 * Key-value pair
 */
export interface KeyValue<K = string, V = unknown> {
  key: K;
  value: V;
}

/**
 * Address
 */
export interface Address {
  street: string;
  city: string;
  state?: string;
  country: string;
  postalCode: string;
  latitude?: number;
  longitude?: number;
}

/**
 * Coordinates
 */
export interface Coordinates {
  latitude: number;
  longitude: number;
}

/**
 * Date range
 */
export interface DateRange {
  start: string;
  end: string;
}

/**
 * Money amount
 */
export interface Money {
  amount: number;
  currency: string;
}

/**
 * Nullable type helper
 */
export type Nullable<T> = T | null;

/**
 * Optional type helper
 */
export type Optional<T> = T | undefined;

/**
 * Make specific keys required
 */
export type RequireKeys<T, K extends keyof T> = T & Required<Pick<T, K>>;

/**
 * Make specific keys optional
 */
export type OptionalKeys<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

/**
 * Deep partial
 */
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};
