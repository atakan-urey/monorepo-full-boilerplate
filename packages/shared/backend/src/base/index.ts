// Base Classes for TypeORM (PostgreSQL/MySQL)
export { BaseService } from './base.service.extended';
export { BaseServiceCore } from './base.service';
export { BaseEntity } from './base.entity';

// Base Classes for MongoDB (Mongoose)
export { BaseMongoService } from './base-mongo.service';
export {
  BaseMongoCaslService,
  AccessDeniedError,
  type BaseMongoCaslOptions,
} from './base-mongo-casl.service';

// Types
export * from './types';

// Advanced Filters
export { parseAdvancedFilters, toTypeORMWhere, toMongoFilter } from './advanced-filters';

// Full-Text Search (PostgreSQL tsvector)
export {
  applyFullTextSearch,
  buildTsQuery,
  buildTsVectorExpression,
  sanitizeSearchQuery,
  TURKISH_FTS_CONFIG,
} from './full-text-search';

export {
  generateFullTextSearchMigration,
  generateAddVectorColumnSQL,
  generateGinIndexSQL,
  generateTriggerSQL,
  generatePopulateVectorSQL,
  generateUnaccentExtensionSQL,
} from './full-text-search-migration';
