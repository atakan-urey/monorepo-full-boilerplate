/**
 * PostgreSQL Full-Text Search Migration Helpers
 *
 * Generates SQL for tsvector columns, GIN indexes, and auto-update triggers.
 * Used in TypeORM migrations to set up full-text search on entities.
 */
import type { FullTextSearchConfig } from '@boilerplate/types';

/**
 * Generate SQL to add a tsvector column to a table
 */
export function generateAddVectorColumnSQL(
  tableName: string,
  config: FullTextSearchConfig,
): string {
  const columnName = config.vectorColumnName || 'search_vector';
  return `ALTER TABLE "${tableName}" ADD COLUMN IF NOT EXISTS "${columnName}" tsvector;`;
}

/**
 * Generate SQL to create a GIN index on the tsvector column
 */
export function generateGinIndexSQL(tableName: string, config: FullTextSearchConfig): string {
  const columnName = config.vectorColumnName || 'search_vector';
  const indexName = `idx_${tableName}_${columnName}`;
  return `CREATE INDEX IF NOT EXISTS "${indexName}" ON "${tableName}" USING GIN ("${columnName}");`;
}

/**
 * Generate SQL to populate the tsvector column from existing data
 */
export function generatePopulateVectorSQL(tableName: string, config: FullTextSearchConfig): string {
  const columnName = config.vectorColumnName || 'search_vector';
  const { fields, weights, language } = config;

  let vectorExpr: string;

  if (weights && Object.keys(weights).length > 0) {
    vectorExpr = fields
      .map((field) => {
        const weight = weights[field] || 'D';
        return `setweight(to_tsvector('${language}', coalesce("${field}", '')), '${weight}')`;
      })
      .join(' || ');
  } else {
    const concatenated = fields.map((field) => `coalesce("${field}", '')`).join(" || ' ' || ");
    vectorExpr = `to_tsvector('${language}', ${concatenated})`;
  }

  return `UPDATE "${tableName}" SET "${columnName}" = ${vectorExpr};`;
}

/**
 * Generate SQL for a trigger function that auto-updates the tsvector column
 */
export function generateTriggerSQL(tableName: string, config: FullTextSearchConfig): string {
  const columnName = config.vectorColumnName || 'search_vector';
  const funcName = `${tableName}_${columnName}_update`;
  const { fields, weights, language } = config;

  let vectorExpr: string;

  if (weights && Object.keys(weights).length > 0) {
    vectorExpr = fields
      .map((field) => {
        const weight = weights[field] || 'D';
        return `setweight(to_tsvector('${language}', coalesce(NEW."${field}", '')), '${weight}')`;
      })
      .join(' || ');
  } else {
    const concatenated = fields.map((field) => `coalesce(NEW."${field}", '')`).join(" || ' ' || ");
    vectorExpr = `to_tsvector('${language}', ${concatenated})`;
  }

  return `
CREATE OR REPLACE FUNCTION "${funcName}"()
RETURNS trigger AS $$
BEGIN
  NEW."${columnName}" := ${vectorExpr};
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_${funcName}" ON "${tableName}";

CREATE TRIGGER "trg_${funcName}"
  BEFORE INSERT OR UPDATE OF ${fields.map((f) => `"${f}"`).join(', ')}
  ON "${tableName}"
  FOR EACH ROW
  EXECUTE FUNCTION "${funcName}"();`.trim();
}

/**
 * Generate SQL to enable the unaccent extension (useful for Turkish fuzzy matching)
 */
export function generateUnaccentExtensionSQL(): string {
  return 'CREATE EXTENSION IF NOT EXISTS unaccent;';
}

/**
 * Generate complete migration SQL for full-text search setup.
 * Returns { up, down } SQL strings for a TypeORM migration.
 *
 * @example
 * ```typescript
 * const { up, down } = generateFullTextSearchMigration('users', {
 *   fields: ['name', 'email'],
 *   weights: { name: 'A', email: 'B' },
 *   language: 'simple',
 *   vectorColumnName: 'search_vector',
 * }, { enableUnaccent: true });
 *
 * // In migration: await queryRunner.query(up);
 * ```
 */
export function generateFullTextSearchMigration(
  tableName: string,
  config: FullTextSearchConfig,
  options?: { enableUnaccent?: boolean },
): { up: string; down: string } {
  const columnName = config.vectorColumnName || 'search_vector';
  const funcName = `${tableName}_${columnName}_update`;

  const upStatements: string[] = [];

  if (options?.enableUnaccent) {
    upStatements.push(generateUnaccentExtensionSQL());
  }

  upStatements.push(
    generateAddVectorColumnSQL(tableName, config),
    generateGinIndexSQL(tableName, config),
    generateTriggerSQL(tableName, config),
    generatePopulateVectorSQL(tableName, config),
  );

  const downStatements = [
    `DROP TRIGGER IF EXISTS "trg_${funcName}" ON "${tableName}";`,
    `DROP FUNCTION IF EXISTS "${funcName}"();`,
    `DROP INDEX IF EXISTS "idx_${tableName}_${columnName}";`,
    `ALTER TABLE "${tableName}" DROP COLUMN IF EXISTS "${columnName}";`,
  ];

  return {
    up: upStatements.join('\n\n'),
    down: downStatements.join('\n'),
  };
}
