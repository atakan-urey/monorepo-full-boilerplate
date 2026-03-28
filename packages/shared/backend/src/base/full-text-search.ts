/**
 * PostgreSQL Full-Text Search (tsvector) Utilities
 *
 * Provides query builder helpers for tsvector-based full-text search
 * with Turkish language support via 'simple' configuration.
 */
import type { SelectQueryBuilder, ObjectLiteral } from 'typeorm';
import type { FullTextSearchConfig, FullTextSearchOptions } from '@boilerplate/types';

/**
 * Default configuration for Turkish full-text search.
 * Uses 'simple' because PostgreSQL has no built-in Turkish stemmer.
 * 'simple' handles tokenization and lowercasing correctly for Turkish.
 */
export const TURKISH_FTS_CONFIG: Omit<FullTextSearchConfig, 'fields'> = {
  language: 'simple',
  vectorColumnName: 'search_vector',
};

/**
 * Sanitize user input for tsquery — prevents injection, keeps Turkish chars.
 */
export function sanitizeSearchQuery(query: string): string {
  return query
    .replace(/[^\w\sığüşöçİĞÜŞÖÇ]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Convert a user search string to a PostgreSQL tsquery expression.
 */
export function buildTsQuery(
  query: string,
  options: Pick<FullTextSearchOptions, 'prefixMatch' | 'useWebSearch' | 'language'>,
): { queryFunction: string; params: Record<string, string> } {
  const sanitized = sanitizeSearchQuery(query);
  const language = options.language || 'simple';

  if (options.useWebSearch) {
    return {
      queryFunction: `websearch_to_tsquery('${language}', :searchQuery)`,
      params: { searchQuery: sanitized },
    };
  }

  if (options.prefixMatch) {
    const prefixQuery = sanitized
      .split(' ')
      .filter(Boolean)
      .map((word) => `${word}:*`)
      .join(' & ');
    return {
      queryFunction: `to_tsquery('${language}', :searchQuery)`,
      params: { searchQuery: prefixQuery },
    };
  }

  return {
    queryFunction: `plainto_tsquery('${language}', :searchQuery)`,
    params: { searchQuery: sanitized },
  };
}

/**
 * Build a tsvector SQL expression from config fields with optional weights.
 */
export function buildTsVectorExpression(
  config: FullTextSearchConfig,
  tableAlias: string = 'entity',
): string {
  const { fields, weights, language } = config;

  if (weights && Object.keys(weights).length > 0) {
    return fields
      .map((field) => {
        const weight = weights[field] || 'D';
        return `setweight(to_tsvector('${language}', coalesce(${tableAlias}.${field}, '')), '${weight}')`;
      })
      .join(' || ');
  }

  const concatenated = fields
    .map((field) => `coalesce(${tableAlias}.${field}, '')`)
    .join(" || ' ' || ");
  return `to_tsvector('${language}', ${concatenated})`;
}

/**
 * Apply full-text search to a TypeORM SelectQueryBuilder.
 * Adds WHERE clause, rank scoring, and headline snippets.
 */
export function applyFullTextSearch<T extends ObjectLiteral>(
  queryBuilder: SelectQueryBuilder<T>,
  config: FullTextSearchConfig,
  options: FullTextSearchOptions,
  tableAlias: string = 'entity',
): SelectQueryBuilder<T> {
  if (!options.query || options.query.trim().length === 0) {
    return queryBuilder;
  }

  const vectorColumn = config.vectorColumnName;
  const { queryFunction, params } = buildTsQuery(options.query, {
    prefixMatch: options.prefixMatch ?? false,
    useWebSearch: options.useWebSearch ?? false,
    language: options.language || config.language,
  });

  // Use stored tsvector column (fast with GIN index) or compute on-the-fly
  if (vectorColumn) {
    queryBuilder.andWhere(`${tableAlias}.${vectorColumn} @@ ${queryFunction}`, params);
  } else {
    const tsVectorExpr = buildTsVectorExpression(config, tableAlias);
    queryBuilder.andWhere(`${tsVectorExpr} @@ ${queryFunction}`, params);
  }

  // Rank scoring
  if (options.includeRank) {
    const rankExpr = vectorColumn
      ? `ts_rank(${tableAlias}.${vectorColumn}, ${queryFunction})`
      : `ts_rank(${buildTsVectorExpression(config, tableAlias)}, ${queryFunction})`;

    queryBuilder.addSelect(rankExpr, 'search_rank');
    queryBuilder.orderBy('search_rank', 'DESC');

    if (options.minRank !== undefined) {
      queryBuilder.andWhere(`${rankExpr} >= :minRank`, {
        minRank: options.minRank,
      });
    }
  }

  // Headline snippets
  if (options.includeHeadline && options.headlineFields) {
    const hlOpts = options.headlineOptions || {};
    const hlOptsStr = [
      hlOpts.startSel ? `StartSel=${hlOpts.startSel}` : '',
      hlOpts.stopSel ? `StopSel=${hlOpts.stopSel}` : '',
      hlOpts.maxWords ? `MaxWords=${hlOpts.maxWords}` : '',
      hlOpts.minWords ? `MinWords=${hlOpts.minWords}` : '',
      hlOpts.maxFragments ? `MaxFragments=${hlOpts.maxFragments}` : '',
    ]
      .filter(Boolean)
      .join(', ');

    const language = options.language || config.language;

    options.headlineFields.forEach((field) => {
      const hlExpr = hlOptsStr
        ? `ts_headline('${language}', ${tableAlias}.${field}, ${queryFunction}, '${hlOptsStr}')`
        : `ts_headline('${language}', ${tableAlias}.${field}, ${queryFunction})`;
      queryBuilder.addSelect(hlExpr, `headline_${field}`);
    });
  }

  return queryBuilder;
}
