/**
 * Search Types
 *
 * Types for PostgreSQL full-text search (tsvector) and Meilisearch integration.
 * Used across backend, frontend, and mobile.
 */

// ============================================
// PostgreSQL Full-Text Search (tsvector)
// ============================================

/**
 * Supported PostgreSQL text search configurations.
 * Use 'simple' for Turkish (no built-in Turkish stemmer in PostgreSQL).
 */
export type FullTextSearchLanguage =
  | 'simple'
  | 'english'
  | 'german'
  | 'french'
  | 'spanish'
  | 'italian'
  | 'dutch'
  | 'portuguese'
  | 'russian';

/**
 * Full-text search configuration for an entity's tsvector column
 */
export interface FullTextSearchConfig {
  /** Fields to include in the tsvector */
  fields: string[];
  /** Weight per field: A (highest) to D (lowest) */
  weights?: Record<string, 'A' | 'B' | 'C' | 'D'>;
  /** PostgreSQL text search config name. Use 'simple' for Turkish. */
  language: FullTextSearchLanguage;
  /** Name of the generated tsvector column (default: 'search_vector') */
  vectorColumnName?: string;
}

/**
 * Options for a full-text search query
 */
export interface FullTextSearchOptions {
  /** Search query string */
  query: string;
  /** Language override */
  language?: FullTextSearchLanguage;
  /** Prefix matching (e.g., 'ali' matches 'aliye') */
  prefixMatch?: boolean;
  /** Use websearch syntax (AND/OR/-/") */
  useWebSearch?: boolean;
  /** Minimum relevance rank threshold (0-1) */
  minRank?: number;
  /** Include relevance rank in results */
  includeRank?: boolean;
  /** Include headline snippets with highlighted matches */
  includeHeadline?: boolean;
  /** Fields to generate headline snippets for */
  headlineFields?: string[];
  /** Headline formatting options */
  headlineOptions?: {
    startSel?: string;
    stopSel?: string;
    maxWords?: number;
    minWords?: number;
    maxFragments?: number;
  };
}

/**
 * A single full-text search result with rank and headline
 */
export interface FullTextSearchResult<T> {
  /** The matched entity */
  data: T;
  /** Relevance rank (0-1, higher = more relevant) */
  rank?: number | undefined;
  /** Headline snippets with highlighted matches */
  headline?: Record<string, string> | undefined;
}

/**
 * Paginated full-text search response
 */
export interface PaginatedFullTextSearchResponse<T> {
  data: FullTextSearchResult<T>[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  /** The processed search query (useful for debugging) */
  searchQuery?: string;
}

// ============================================
// Meilisearch
// ============================================

/**
 * Meilisearch search query options
 */
export interface SearchOptions {
  /** Search query string */
  query: string;
  /** Max results to return */
  limit?: number;
  /** Results to skip (pagination) */
  offset?: number;
  /** Filter expressions (e.g., ["status = active", "category IN [a, b]"]) */
  filter?: string | string[];
  /** Attributes to facet on */
  facets?: string[];
  /** Attributes to retrieve */
  attributesToRetrieve?: string[];
  /** Attributes to highlight */
  attributesToHighlight?: string[];
  /** Attributes to crop */
  attributesToCrop?: string[];
  /** Crop length */
  cropLength?: number;
  /** Sort criteria (e.g., ["price:asc", "date:desc"]) */
  sort?: string[];
  /** Show match positions */
  showMatchesPosition?: boolean;
  /** Highlight pre-tag */
  highlightPreTag?: string;
  /** Highlight post-tag */
  highlightPostTag?: string;
}

/**
 * A single Meilisearch hit
 */
export interface SearchHit<T = Record<string, unknown>> {
  /** The matched document */
  document: T;
  /** Formatted/highlighted version */
  _formatted?: Partial<T> | undefined;
  /** Match positions */
  _matchesPosition?: Partial<Record<string, Array<{ start: number; length: number }>>> | undefined;
  /** Ranking score */
  _rankingScore?: number | undefined;
}

/**
 * Meilisearch search result
 */
export interface SearchResult<T = Record<string, unknown>> {
  /** Matching documents */
  hits: SearchHit<T>[];
  /** Estimated total matches */
  estimatedTotalHits: number;
  /** Processing time in ms */
  processingTimeMs: number;
  /** The query searched */
  query: string;
  /** Number of results returned */
  limit: number;
  /** Number of results skipped */
  offset: number;
  /** Facet distribution (if requested) */
  facetDistribution?: Record<string, Record<string, number>> | undefined;
  /** Facet stats for numeric facets */
  facetStats?: Record<string, { min: number; max: number }> | undefined;
}

/**
 * Meilisearch index configuration
 */
export interface SearchIndexConfig {
  /** Unique index name (uid) */
  indexName: string;
  /** Primary key field name */
  primaryKey: string;
  /** Searchable fields */
  searchableAttributes?: string[];
  /** Filterable fields */
  filterableAttributes?: string[];
  /** Sortable fields */
  sortableAttributes?: string[];
  /** Displayed fields in results */
  displayedAttributes?: string[];
  /** Distinct attribute */
  distinctAttribute?: string;
  /** Stop words */
  stopWords?: string[];
  /** Synonyms mapping */
  synonyms?: Record<string, string[]>;
  /** Ranking rules */
  rankingRules?: string[];
}

/**
 * Meilisearch async task status
 */
export type SearchTaskStatus = 'enqueued' | 'processing' | 'succeeded' | 'failed' | 'canceled';

/**
 * Meilisearch task info
 */
export interface SearchTaskInfo {
  taskUid: number;
  indexUid: string | undefined;
  status: SearchTaskStatus;
  type: string;
  enqueuedAt: string;
  startedAt?: string | undefined;
  finishedAt?: string | undefined;
  error?:
    | {
        message: string;
        code: string;
        type: string;
        link: string;
      }
    | null
    | undefined;
}
