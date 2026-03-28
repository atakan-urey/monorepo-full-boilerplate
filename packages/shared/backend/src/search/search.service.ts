/**
 * Base Search Service for Meilisearch
 *
 * Generic service for document indexing, searching, and index management.
 * Extend this class for entity-specific search services.
 *
 * @example
 * ```typescript
 * class UserSearchService extends BaseSearchService<UserSearchDoc> {
 *   constructor() {
 *     super({
 *       indexName: 'users',
 *       primaryKey: 'id',
 *       searchableAttributes: ['name', 'email'],
 *       filterableAttributes: ['role', 'status'],
 *     });
 *   }
 * }
 * ```
 */
import type { MeiliSearch, Index, EnqueuedTask, SearchParams } from 'meilisearch';
import { MeilisearchManager } from '../config/meilisearch.config';
import { createLogger } from '../logger';
import type {
  SearchOptions,
  SearchResult,
  SearchIndexConfig,
  SearchTaskInfo,
} from '@boilerplate/types';

const logger = createLogger('search-service');

export class BaseSearchService<T extends Record<string, unknown>> {
  protected client: MeiliSearch;
  protected index: Index;
  protected indexConfig: SearchIndexConfig;

  constructor(config: SearchIndexConfig) {
    this.indexConfig = config;
    this.client = MeilisearchManager.getInstance();
    this.index = this.client.index(config.indexName);
  }

  /**
   * Initialize the index with configured settings.
   * Call once during app startup.
   */
  async initializeIndex(): Promise<void> {
    try {
      await this.client.createIndex(this.indexConfig.indexName, {
        primaryKey: this.indexConfig.primaryKey,
      });

      const settings: Record<string, unknown> = {};

      if (this.indexConfig.searchableAttributes) {
        settings['searchableAttributes'] = this.indexConfig.searchableAttributes;
      }
      if (this.indexConfig.filterableAttributes) {
        settings['filterableAttributes'] = this.indexConfig.filterableAttributes;
      }
      if (this.indexConfig.sortableAttributes) {
        settings['sortableAttributes'] = this.indexConfig.sortableAttributes;
      }
      if (this.indexConfig.displayedAttributes) {
        settings['displayedAttributes'] = this.indexConfig.displayedAttributes;
      }
      if (this.indexConfig.distinctAttribute) {
        settings['distinctAttribute'] = this.indexConfig.distinctAttribute;
      }
      if (this.indexConfig.stopWords) {
        settings['stopWords'] = this.indexConfig.stopWords;
      }
      if (this.indexConfig.synonyms) {
        settings['synonyms'] = this.indexConfig.synonyms;
      }
      if (this.indexConfig.rankingRules) {
        settings['rankingRules'] = this.indexConfig.rankingRules;
      }

      if (Object.keys(settings).length > 0) {
        await this.index.updateSettings(settings);
      }

      logger.info(`Search index initialized: ${this.indexConfig.indexName}`);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      if (!message.includes('already exists')) {
        logger.error(`Failed to initialize search index: ${this.indexConfig.indexName}`, {
          error: message,
        });
        throw error;
      }
    }
  }

  /**
   * Search documents
   */
  async search(options: SearchOptions): Promise<SearchResult<T>> {
    try {
      const params: SearchParams = {
        limit: options.limit ?? 20,
        offset: options.offset ?? 0,
      };

      if (options.filter) params.filter = options.filter;
      if (options.facets) params.facets = options.facets;
      if (options.attributesToRetrieve) params.attributesToRetrieve = options.attributesToRetrieve;
      if (options.attributesToHighlight)
        params.attributesToHighlight = options.attributesToHighlight;
      if (options.attributesToCrop) params.attributesToCrop = options.attributesToCrop;
      if (options.cropLength !== undefined) params.cropLength = options.cropLength;
      if (options.sort) params.sort = options.sort;
      if (options.showMatchesPosition !== undefined)
        params.showMatchesPosition = options.showMatchesPosition;
      if (options.highlightPreTag) params.highlightPreTag = options.highlightPreTag;
      if (options.highlightPostTag) params.highlightPostTag = options.highlightPostTag;

      const result = await this.index.search(options.query, params);

      return {
        hits: result.hits.map((hit) => ({
          document: hit as T,
          _formatted: hit._formatted as Partial<T> | undefined,
          _matchesPosition: hit._matchesPosition,
          _rankingScore: hit._rankingScore,
        })),
        estimatedTotalHits: result.estimatedTotalHits ?? 0,
        processingTimeMs: result.processingTimeMs,
        query: result.query,
        limit: result.limit,
        offset: result.offset,
        facetDistribution: result.facetDistribution,
        facetStats: result.facetStats,
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error(`Search failed on index ${this.indexConfig.indexName}`, {
        error: message,
        query: options.query,
      });
      throw error;
    }
  }

  /**
   * Add or update a single document
   */
  async indexDocument(document: T): Promise<EnqueuedTask> {
    try {
      const task = await this.index.addDocuments([document as Record<string, unknown>]);
      logger.debug(`Document indexed in ${this.indexConfig.indexName}`, {
        taskUid: task.taskUid,
      });
      return task;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to index document in ${this.indexConfig.indexName}`, { error: message });
      throw error;
    }
  }

  /**
   * Add or update multiple documents (batch)
   */
  async indexDocuments(documents: T[], batchSize: number = 1000): Promise<EnqueuedTask[]> {
    const tasks: EnqueuedTask[] = [];

    for (let i = 0; i < documents.length; i += batchSize) {
      const batch = documents.slice(i, i + batchSize);
      const task = await this.index.addDocuments(batch as Record<string, unknown>[]);
      tasks.push(task);
      logger.debug(`Batch indexed in ${this.indexConfig.indexName}`, {
        batchNumber: Math.floor(i / batchSize) + 1,
        batchSize: batch.length,
        taskUid: task.taskUid,
      });
    }

    return tasks;
  }

  /**
   * Delete a document by ID
   */
  async deleteDocument(documentId: string | number): Promise<EnqueuedTask> {
    try {
      const task = await this.index.deleteDocument(documentId);
      logger.debug(`Document deleted from ${this.indexConfig.indexName}`, {
        documentId,
        taskUid: task.taskUid,
      });
      return task;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to delete document from ${this.indexConfig.indexName}`, {
        error: message,
        documentId,
      });
      throw error;
    }
  }

  /**
   * Delete multiple documents by IDs
   */
  async deleteDocuments(documentIds: string[]): Promise<EnqueuedTask> {
    return this.index.deleteDocuments(documentIds);
  }

  /**
   * Delete all documents from the index
   */
  async deleteAllDocuments(): Promise<EnqueuedTask> {
    logger.warn(`Deleting all documents from ${this.indexConfig.indexName}`);
    return this.index.deleteAllDocuments();
  }

  /**
   * Get a document by its primary key
   */
  async getDocument(documentId: string | number): Promise<T | null> {
    try {
      return (await this.index.getDocument(documentId)) as T;
    } catch (error: unknown) {
      const errObj = error as Record<string, unknown>;
      if (errObj['code'] === 'document_not_found') {
        return null;
      }
      throw error;
    }
  }

  /**
   * Wait for an async task to complete
   */
  async waitForTask(taskUid: number, timeoutMs: number = 5000): Promise<SearchTaskInfo> {
    const task = await this.client.waitForTask(taskUid, {
      timeOutMs: timeoutMs,
    });
    return {
      taskUid: task.uid,
      indexUid: task.indexUid,
      status: task.status as SearchTaskInfo['status'],
      type: task.type,
      enqueuedAt: String(task.enqueuedAt),
      startedAt: task.startedAt ? String(task.startedAt) : undefined,
      finishedAt: task.finishedAt ? String(task.finishedAt) : undefined,
      error: task.error ?? undefined,
    };
  }

  /**
   * Get index stats
   */
  async getStats() {
    return this.index.getStats();
  }

  /**
   * Delete the entire index
   */
  async deleteIndex(): Promise<void> {
    await this.client.deleteIndex(this.indexConfig.indexName);
    logger.info(`Search index deleted: ${this.indexConfig.indexName}`);
  }
}
