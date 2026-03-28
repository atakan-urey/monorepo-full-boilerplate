/**
 * Searchable Mixin
 *
 * Provides search sync hooks for auto-syncing entities to Meilisearch.
 * Uses composition (not inheritance) since BaseService is already the base class.
 *
 * @example
 * ```typescript
 * const searchHooks = createSearchableHooks<User, UserSearchDoc>({
 *   indexConfig: { indexName: 'users', primaryKey: 'id', searchableAttributes: ['name', 'email'] },
 *   toSearchDocument: (user) => ({ id: user.id, name: user.name, email: user.email }),
 * });
 *
 * class UserService extends BaseService<User> {
 *   async create(data) {
 *     const entity = await super.create(data);
 *     await searchHooks.syncToSearch(entity);
 *     return entity;
 *   }
 *
 *   async search(query: string) {
 *     return searchHooks.searchService.search({ query });
 *   }
 * }
 * ```
 */
import { BaseSearchService } from './search.service';
import type { SearchIndexConfig } from '@boilerplate/types';
import { createLogger } from '../logger';

const logger = createLogger('searchable');

/**
 * Configuration for making a service searchable
 */
export interface SearchableConfig<TEntity> {
  /** Search index configuration */
  indexConfig: SearchIndexConfig;
  /** Transform entity to search document (strip sensitive fields, flatten, etc.) */
  toSearchDocument: (entity: TEntity) => Record<string, unknown>;
}

/**
 * Create search sync hooks for a service.
 * Returns an object with sync methods and the underlying search service.
 */
export function createSearchableHooks<TEntity, TSearchDoc extends Record<string, unknown>>(
  config: SearchableConfig<TEntity>,
) {
  const searchService = new BaseSearchService<TSearchDoc>(config.indexConfig);

  return {
    /** The underlying search service for direct queries */
    searchService,

    /** Sync a single entity to the search index (non-blocking, logs errors) */
    async syncToSearch(entity: TEntity): Promise<void> {
      try {
        const doc = config.toSearchDocument(entity) as TSearchDoc;
        await searchService.indexDocument(doc);
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        logger.error('Failed to sync entity to search index', {
          index: config.indexConfig.indexName,
          error: message,
        });
      }
    },

    /** Remove a document from the search index */
    async removeFromSearch(documentId: string | number): Promise<void> {
      try {
        await searchService.deleteDocument(documentId);
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        logger.error('Failed to remove entity from search index', {
          index: config.indexConfig.indexName,
          documentId,
          error: message,
        });
      }
    },

    /** Bulk sync entities to the search index */
    async bulkSyncToSearch(entities: TEntity[], batchSize?: number): Promise<void> {
      try {
        const docs = entities.map(config.toSearchDocument) as TSearchDoc[];
        await searchService.indexDocuments(docs, batchSize);
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        logger.error('Failed to bulk sync entities to search index', {
          index: config.indexConfig.indexName,
          count: entities.length,
          error: message,
        });
      }
    },

    /** Initialize the search index (call once at app startup) */
    async initializeSearchIndex(): Promise<void> {
      await searchService.initializeIndex();
    },
  };
}
