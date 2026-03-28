#!/usr/bin/env tsx
/**
 * Database Schema Diagram Generator
 *
 * Generates Mermaid ERD diagrams from TypeORM entities.
 * Supports both PostgreSQL and MongoDB schemas.
 *
 * Usage:
 *   pnpm db:diagram                    # Generate from default paths
 *   pnpm db:diagram --output ./docs    # Custom output directory
 *   pnpm db:diagram --format svg       # Generate SVG (requires mmdc CLI)
 *
 * @example
 * ```bash
 * # Generate Mermaid diagram
 * pnpm db:diagram
 *
 * # View in VS Code with Mermaid extension
 * # Or paste into https://mermaid.live
 * ```
 */

import * as fs from 'fs';
import * as path from 'path';
import { glob } from 'glob';

// ============================================
// Types
// ============================================

interface EntityColumn {
  name: string;
  type: string;
  isPrimary: boolean;
  isNullable: boolean;
  isUnique: boolean;
  isArray?: boolean;
  default?: string;
  comment?: string;
}

interface EntityRelation {
  type: 'one-to-one' | 'one-to-many' | 'many-to-one' | 'many-to-many';
  target: string;
  propertyName: string;
  isNullable?: boolean;
  cascade?: boolean;
}

interface ParsedEntity {
  name: string;
  tableName: string;
  columns: EntityColumn[];
  relations: EntityRelation[];
  indices?: string[];
  isAbstract?: boolean;
  extends?: string;
}

interface GeneratorConfig {
  entityPaths: string[];
  outputDir: string;
  outputFileName: string;
  format: 'mermaid' | 'svg' | 'png';
  includeAbstract: boolean;
  showIndices: boolean;
  title?: string;
}

// ============================================
// Entity Parser
// ============================================

/**
 * Parse TypeORM entity file content
 */
function parseEntityFile(content: string, _fileName: string): ParsedEntity | null {
  // Extract class name
  const classMatch = content.match(
    /@Entity\s*\(\s*['"]?(\w+)?['"]?\s*\)[\s\S]*?(?:export\s+)?class\s+(\w+)/,
  );
  if (!classMatch) {
    return null;
  }

  const tableName = classMatch[1] || classMatch[2].toLowerCase() + 's';
  const className = classMatch[2];

  // Check if extends something
  const extendsMatch = content.match(/class\s+\w+\s+extends\s+(\w+)/);
  const extendsClass = extendsMatch?.[1];

  // Parse columns
  const columns: EntityColumn[] = [];
  const columnRegex =
    /@(PrimaryGeneratedColumn|PrimaryColumn|Column|CreateDateColumn|UpdateDateColumn|DeleteDateColumn)\s*\(([^)]*)\)[\s\S]*?(?:@\w+\([^)]*\)\s*)*(\w+)\s*[?!]?\s*:\s*([^;=]+)/g;

  let match;
  while ((match = columnRegex.exec(content)) !== null) {
    const [, decorator, options, name, typeStr] = match;

    const isPrimary = decorator.includes('Primary');
    const isNullable = options.includes('nullable: true') || typeStr.includes('null');
    const isUnique = options.includes('unique: true');
    const isArray = typeStr.includes('[]');

    // Parse type
    let type = typeStr.trim().replace(/[?!]/g, '').split('|')[0].trim();
    if (type === 'Date') type = 'timestamp';
    if (type === 'boolean') type = 'bool';

    // Extract default value
    const defaultMatch = options.match(/default:\s*(['"]?[^,}'"]+['"]?)/);
    const defaultValue = defaultMatch?.[1];

    columns.push({
      name,
      type,
      isPrimary,
      isNullable,
      isUnique,
      isArray,
      default: defaultValue,
    });
  }

  // Parse relations
  const relations: EntityRelation[] = [];
  const relationRegex =
    /@(OneToOne|OneToMany|ManyToOne|ManyToMany)\s*\(\s*\(\)\s*=>\s*(\w+)[^)]*\)[\s\S]*?(\w+)\s*[?!]?\s*:/g;

  while ((match = relationRegex.exec(content)) !== null) {
    const [, relationType, target, propertyName] = match;

    const typeMap: Record<string, EntityRelation['type']> = {
      OneToOne: 'one-to-one',
      OneToMany: 'one-to-many',
      ManyToOne: 'many-to-one',
      ManyToMany: 'many-to-many',
    };

    relations.push({
      type: typeMap[relationType],
      target,
      propertyName,
    });
  }

  // Parse indices
  const indices: string[] = [];
  const indexRegex = /@Index\s*\(\s*\[([^\]]+)\]/g;
  while ((match = indexRegex.exec(content)) !== null) {
    indices.push(match[1].replace(/['"]/g, '').trim());
  }

  return {
    name: className,
    tableName,
    columns,
    relations,
    indices,
    extends: extendsClass,
  };
}

/**
 * Parse Mongoose schema file content
 */
function parseMongooseSchema(content: string, _fileName: string): ParsedEntity | null {
  // Extract schema name
  const schemaMatch = content.match(
    /(?:const|let)\s+(\w+)Schema\s*=\s*new\s+(?:mongoose\.)?Schema/,
  );
  if (!schemaMatch) {
    return null;
  }

  const className = schemaMatch[1];
  const tableName = className.toLowerCase() + 's';

  // Parse fields from schema definition
  const columns: EntityColumn[] = [];
  const fieldRegex =
    /(\w+)\s*:\s*\{([^}]+)\}|(\w+)\s*:\s*(String|Number|Boolean|Date|\[\w+\]|ObjectId)/g;

  let match;
  while ((match = fieldRegex.exec(content)) !== null) {
    const name = match[1] || match[3];
    const options = match[2] || '';
    let type = match[4] || 'mixed';

    // Parse type from options
    const typeMatch = options.match(/type:\s*(\w+)/);
    if (typeMatch) {
      type = typeMatch[1];
    }

    const isPrimary = name === '_id';
    const isNullable = !options.includes('required: true') && !options.includes('required:true');
    const isUnique = options.includes('unique: true');
    const isArray = type.startsWith('[') || options.includes('type: [');

    // Normalize type
    if (type === 'String') type = 'string';
    if (type === 'Number') type = 'number';
    if (type === 'Boolean') type = 'bool';
    if (type === 'ObjectId') type = 'ObjectId';

    columns.push({
      name,
      type,
      isPrimary,
      isNullable,
      isUnique,
      isArray,
    });
  }

  // Parse references (relations)
  const relations: EntityRelation[] = [];
  const refRegex = /(\w+)\s*:\s*\{[^}]*ref:\s*['"](\w+)['"]/g;

  while ((match = refRegex.exec(content)) !== null) {
    relations.push({
      type: 'many-to-one',
      target: match[2],
      propertyName: match[1],
    });
  }

  return {
    name: className,
    tableName,
    columns,
    relations,
  };
}

// ============================================
// Mermaid Generator
// ============================================

/**
 * Generate Mermaid ERD from parsed entities
 */
function generateMermaidERD(entities: ParsedEntity[], config: GeneratorConfig): string {
  const lines: string[] = [];

  // Header
  lines.push('---');
  lines.push(`title: ${config.title || 'Database Schema'}`);
  lines.push('---');
  lines.push('erDiagram');
  lines.push('');

  // Entity definitions
  for (const entity of entities) {
    if (entity.isAbstract && !config.includeAbstract) {
      continue;
    }

    lines.push(`    ${entity.name} {`);

    for (const col of entity.columns) {
      const flags: string[] = [];
      if (col.isPrimary) flags.push('PK');
      if (col.isUnique && !col.isPrimary) flags.push('UK');
      // FK is handled in relations

      const flagStr = flags.length > 0 ? ` "${flags.join(',')}"` : '';
      const comment = col.comment ? ` "${col.comment}"` : '';
      const type = col.isArray ? `${col.type}[]` : col.type;

      lines.push(`        ${type} ${col.name}${flagStr}${comment}`);
    }

    lines.push('    }');
    lines.push('');
  }

  // Relationships
  const relationshipSymbols: Record<string, string> = {
    'one-to-one': '||--||',
    'one-to-many': '||--o{',
    'many-to-one': '}o--||',
    'many-to-many': '}o--o{',
  };

  const addedRelations = new Set<string>();

  for (const entity of entities) {
    for (const rel of entity.relations) {
      // Find target entity
      const targetEntity = entities.find((e) => e.name === rel.target);
      if (!targetEntity) continue;

      // Avoid duplicate relations
      const relationKey = [entity.name, targetEntity.name].sort().join('-');
      if (addedRelations.has(relationKey)) continue;
      addedRelations.add(relationKey);

      const symbol = relationshipSymbols[rel.type] || '||--||';
      const label = rel.propertyName || '';

      lines.push(`    ${entity.name} ${symbol} ${targetEntity.name} : "${label}"`);
    }
  }

  return lines.join('\n');
}

// ============================================
// Main
// ============================================

async function main(): Promise<void> {
  const args = process.argv.slice(2);

  // Parse arguments
  const config: GeneratorConfig = {
    entityPaths: [
      './packages/backend/*/src/entities/**/*.entity.ts',
      './packages/shared/backend/src/base/*.entity.ts',
      './packages/backend/*/src/schemas/**/*.schema.ts',
    ],
    outputDir: args.includes('--output') ? args[args.indexOf('--output') + 1] : './docs/database',
    outputFileName: 'schema.mmd',
    format: (args.includes('--format')
      ? args[args.indexOf('--format') + 1]
      : 'mermaid') as 'mermaid',
    includeAbstract: args.includes('--include-abstract'),
    showIndices: args.includes('--show-indices'),
    title: args.includes('--title') ? args[args.indexOf('--title') + 1] : 'Database Schema',
  };

  console.log('🔍 Scanning for entity files...');
  console.log(`   Paths: ${config.entityPaths.join(', ')}`);

  // Find all entity files
  const files: string[] = [];
  for (const pattern of config.entityPaths) {
    const matches = await glob(pattern, { cwd: process.cwd() });
    files.push(...matches);
  }

  if (files.length === 0) {
    console.log('⚠️  No entity files found. Creating example schema...');

    // Create example entities for documentation
    const exampleEntities: ParsedEntity[] = [
      {
        name: 'User',
        tableName: 'users',
        columns: [
          { name: 'id', type: 'uuid', isPrimary: true, isNullable: false, isUnique: true },
          { name: 'email', type: 'string', isPrimary: false, isNullable: false, isUnique: true },
          {
            name: 'password',
            type: 'string',
            isPrimary: false,
            isNullable: false,
            isUnique: false,
          },
          {
            name: 'firstName',
            type: 'string',
            isPrimary: false,
            isNullable: true,
            isUnique: false,
          },
          { name: 'lastName', type: 'string', isPrimary: false, isNullable: true, isUnique: false },
          { name: 'role', type: 'enum', isPrimary: false, isNullable: false, isUnique: false },
          { name: 'isActive', type: 'bool', isPrimary: false, isNullable: false, isUnique: false },
          {
            name: 'createdAt',
            type: 'timestamp',
            isPrimary: false,
            isNullable: false,
            isUnique: false,
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            isPrimary: false,
            isNullable: false,
            isUnique: false,
          },
        ],
        relations: [
          { type: 'one-to-many', target: 'Post', propertyName: 'posts' },
          { type: 'one-to-many', target: 'Session', propertyName: 'sessions' },
        ],
      },
      {
        name: 'Post',
        tableName: 'posts',
        columns: [
          { name: 'id', type: 'uuid', isPrimary: true, isNullable: false, isUnique: true },
          { name: 'title', type: 'string', isPrimary: false, isNullable: false, isUnique: false },
          { name: 'content', type: 'text', isPrimary: false, isNullable: true, isUnique: false },
          { name: 'status', type: 'enum', isPrimary: false, isNullable: false, isUnique: false },
          { name: 'authorId', type: 'uuid', isPrimary: false, isNullable: false, isUnique: false },
          {
            name: 'createdAt',
            type: 'timestamp',
            isPrimary: false,
            isNullable: false,
            isUnique: false,
          },
        ],
        relations: [
          { type: 'many-to-one', target: 'User', propertyName: 'author' },
          { type: 'many-to-many', target: 'Tag', propertyName: 'tags' },
        ],
      },
      {
        name: 'Tag',
        tableName: 'tags',
        columns: [
          { name: 'id', type: 'uuid', isPrimary: true, isNullable: false, isUnique: true },
          { name: 'name', type: 'string', isPrimary: false, isNullable: false, isUnique: true },
          { name: 'slug', type: 'string', isPrimary: false, isNullable: false, isUnique: true },
        ],
        relations: [{ type: 'many-to-many', target: 'Post', propertyName: 'posts' }],
      },
      {
        name: 'Session',
        tableName: 'sessions',
        columns: [
          { name: 'id', type: 'uuid', isPrimary: true, isNullable: false, isUnique: true },
          { name: 'userId', type: 'uuid', isPrimary: false, isNullable: false, isUnique: false },
          { name: 'token', type: 'string', isPrimary: false, isNullable: false, isUnique: true },
          {
            name: 'deviceInfo',
            type: 'jsonb',
            isPrimary: false,
            isNullable: true,
            isUnique: false,
          },
          {
            name: 'expiresAt',
            type: 'timestamp',
            isPrimary: false,
            isNullable: false,
            isUnique: false,
          },
        ],
        relations: [{ type: 'many-to-one', target: 'User', propertyName: 'user' }],
      },
    ];

    const mermaid = generateMermaidERD(exampleEntities, config);

    // Ensure output directory exists
    fs.mkdirSync(config.outputDir, { recursive: true });

    // Write Mermaid file
    const outputPath = path.join(config.outputDir, config.outputFileName);
    fs.writeFileSync(outputPath, mermaid, 'utf-8');
    console.log(`✅ Example schema diagram generated: ${outputPath}`);

    return;
  }

  console.log(`📁 Found ${files.length} entity files`);

  // Parse all entities
  const entities: ParsedEntity[] = [];

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf-8');
    const fileName = path.basename(file);

    let entity: ParsedEntity | null = null;

    // Try TypeORM first
    if (file.includes('.entity.')) {
      entity = parseEntityFile(content, fileName);
    }
    // Try Mongoose
    else if (file.includes('.schema.')) {
      entity = parseMongooseSchema(content, fileName);
    }

    if (entity) {
      entities.push(entity);
      console.log(
        `   ✓ Parsed: ${entity.name} (${entity.columns.length} columns, ${entity.relations.length} relations)`,
      );
    }
  }

  if (entities.length === 0) {
    console.log('⚠️  No entities could be parsed');
    return;
  }

  // Generate Mermaid diagram
  console.log('\n📊 Generating diagram...');
  const mermaid = generateMermaidERD(entities, config);

  // Ensure output directory exists
  fs.mkdirSync(config.outputDir, { recursive: true });

  // Write Mermaid file
  const outputPath = path.join(config.outputDir, config.outputFileName);
  fs.writeFileSync(outputPath, mermaid, 'utf-8');
  console.log(`✅ Schema diagram generated: ${outputPath}`);

  // Generate SVG if requested
  if (config.format === 'svg' || config.format === 'png') {
    console.log(`\n📷 Generating ${config.format.toUpperCase()}...`);
    console.log('   Note: This requires mmdc (mermaid-cli) to be installed');
    console.log('   Install with: npm install -g @mermaid-js/mermaid-cli');

    const { exec } = await import('child_process');
    const { promisify } = await import('util');
    const execAsync = promisify(exec);

    const imageOutput = outputPath.replace('.mmd', `.${config.format}`);
    try {
      await execAsync(`mmdc -i "${outputPath}" -o "${imageOutput}"`);
      console.log(`✅ Image generated: ${imageOutput}`);
    } catch {
      console.log('❌ Failed to generate image. Make sure mermaid-cli is installed.');
    }
  }

  console.log('\n📖 View the diagram:');
  console.log('   - VS Code: Install "Mermaid Preview" extension');
  console.log('   - Online: Paste content into https://mermaid.live');
  console.log('   - CLI: npx @mermaid-js/mermaid-cli -i schema.mmd -o schema.svg');
}

main().catch(console.error);
