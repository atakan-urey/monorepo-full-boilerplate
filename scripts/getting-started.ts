#!/usr/bin/env tsx
/**
 * Interactive Getting Started Wizard
 *
 * Generates customized configuration files based on user preferences.
 *
 * Usage:
 *   pnpm start:wizard
 *   pnpm tsx scripts/getting-started.ts
 *
 * @example
 * ```bash
 * $ pnpm start:wizard
 *
 * Welcome to the Boilerplate Setup Wizard!
 * This will help you configure your project.
 *
 * ? What is your project name? my-awesome-app
 * ? Which database(s) will you use? PostgreSQL
 * ...
 * ```
 */

import * as fs from 'fs';
import * as path from 'path';
import * as readline from 'readline';

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  cyan: '\x1b[36m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  magenta: '\x1b[35m',
  blue: '\x1b[34m',
};

// Unicode symbols
const symbols = {
  check: '\u2714',
  cross: '\u2718',
  arrow: '\u25B6',
  star: '\u2605',
  bullet: '\u25CF',
  spinner: [
    '\u280B',
    '\u2819',
    '\u2839',
    '\u2838',
    '\u283C',
    '\u2834',
    '\u2826',
    '\u2827',
    '\u2807',
    '\u280F',
  ],
};

// Template imports (inline to avoid build issues)
interface EnvTemplateOptions {
  projectName: string;
  database: 'postgresql' | 'mongodb' | 'both';
  messageBroker: 'kafka' | 'rabbitmq' | 'none';
  searchEngine: 'meilisearch' | 'tsvector' | 'none';
  features: {
    graphql: boolean;
    websocket: boolean;
    queue: boolean;
    featureFlags: boolean;
    abTesting: boolean;
    storage: boolean;
    email: boolean;
    ai: boolean;
  };
  ports: {
    api: number;
    web: number;
  };
}

interface DockerComposeOptions {
  projectName: string;
  database: 'postgresql' | 'mongodb' | 'both';
  messageBroker: 'kafka' | 'rabbitmq' | 'none';
  searchEngine: 'meilisearch' | 'tsvector' | 'none';
  features: {
    queue: boolean;
    observability: boolean;
  };
}

// ============================================
// CLI Utilities
// ============================================

class CLI {
  private rl: readline.Interface;

  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
  }

  private print(text: string): void {
    process.stdout.write(text);
  }

  private println(text: string = ''): void {
    console.log(text);
  }

  async prompt(question: string, defaultValue?: string): Promise<string> {
    const defaultText = defaultValue ? ` ${colors.dim}(${defaultValue})${colors.reset}` : '';
    return new Promise((resolve) => {
      this.rl.question(`${colors.cyan}?${colors.reset} ${question}${defaultText}: `, (answer) => {
        resolve(answer.trim() || defaultValue || '');
      });
    });
  }

  async select<T extends string>(
    question: string,
    options: { value: T; label: string }[],
  ): Promise<T> {
    this.println(`\n${colors.cyan}?${colors.reset} ${question}`);
    options.forEach((opt, i) => {
      this.println(`  ${colors.dim}${i + 1}.${colors.reset} ${opt.label}`);
    });

    while (true) {
      const answer = await this.prompt('Enter number', '1');
      const index = parseInt(answer, 10) - 1;
      if (index >= 0 && index < options.length) {
        this.println(`  ${colors.green}${symbols.check}${colors.reset} ${options[index].label}`);
        return options[index].value;
      }
      this.println(
        `  ${colors.red}Invalid selection. Please enter 1-${options.length}${colors.reset}`,
      );
    }
  }

  async multiSelect<T extends string>(
    question: string,
    options: { value: T; label: string; default?: boolean }[],
  ): Promise<T[]> {
    this.println(
      `\n${colors.cyan}?${colors.reset} ${question} ${colors.dim}(comma-separated numbers)${colors.reset}`,
    );
    const defaultSelections = options
      .map((opt, i) => (opt.default ? i + 1 : null))
      .filter((i) => i !== null)
      .join(',');

    options.forEach((opt, i) => {
      const marker = opt.default ? `${colors.green}${symbols.check}${colors.reset}` : ' ';
      this.println(`  ${marker} ${colors.dim}${i + 1}.${colors.reset} ${opt.label}`);
    });

    const answer = await this.prompt('Enter numbers', defaultSelections);
    const indices = answer
      .split(',')
      .map((s) => parseInt(s.trim(), 10) - 1)
      .filter((i) => i >= 0 && i < options.length);

    const selected = indices.map((i) => options[i].value);
    this.println(
      `  ${colors.green}${symbols.check}${colors.reset} Selected: ${indices.map((i) => options[i].label).join(', ')}`,
    );
    return selected;
  }

  async confirm(question: string, defaultValue: boolean = true): Promise<boolean> {
    const hint = defaultValue ? 'Y/n' : 'y/N';
    const answer = await this.prompt(`${question} ${colors.dim}(${hint})${colors.reset}`);

    if (answer === '') return defaultValue;
    return answer.toLowerCase().startsWith('y');
  }

  spinner(text: string): { stop: (success?: boolean, message?: string) => void } {
    let i = 0;
    const interval = setInterval(() => {
      this.print(
        `\r${colors.cyan}${symbols.spinner[i % symbols.spinner.length]}${colors.reset} ${text}`,
      );
      i++;
    }, 80);

    return {
      stop: (success = true, message?: string) => {
        clearInterval(interval);
        const icon = success ? `${colors.green}${symbols.check}` : `${colors.red}${symbols.cross}`;
        this.print(`\r${icon}${colors.reset} ${message || text}\n`);
      },
    };
  }

  box(title: string, content: string[]): void {
    const width = Math.max(title.length + 4, ...content.map((c) => c.length + 4));
    const line = '\u2500'.repeat(width);

    this.println(`\n${colors.cyan}\u250C${line}\u2510${colors.reset}`);
    this.println(
      `${colors.cyan}\u2502${colors.reset} ${colors.bold}${title.padEnd(width - 2)}${colors.reset} ${colors.cyan}\u2502${colors.reset}`,
    );
    this.println(`${colors.cyan}\u251C${line}\u2524${colors.reset}`);
    content.forEach((c) => {
      this.println(
        `${colors.cyan}\u2502${colors.reset} ${c.padEnd(width - 2)} ${colors.cyan}\u2502${colors.reset}`,
      );
    });
    this.println(`${colors.cyan}\u2514${line}\u2518${colors.reset}`);
  }

  close(): void {
    this.rl.close();
  }
}

// ============================================
// Template Generators (simplified inline versions)
// ============================================

function generateEnvTemplate(options: EnvTemplateOptions): string {
  const sections: string[] = [];

  sections.push(`# ============================================
# ${options.projectName.toUpperCase()} - Environment Configuration
# ============================================
# Generated by: pnpm start:wizard
# Documentation: docs/GETTING_STARTED.md
# ============================================

# General
NODE_ENV=development
APP_NAME=${options.projectName}
APP_VERSION=1.0.0

# Server
API_PORT=${options.ports.api}
WEB_PORT=${options.ports.web}
HOST=0.0.0.0

# Security - CHANGE THESE IN PRODUCTION!
# Generate with: openssl rand -base64 32
JWT_SECRET=CHANGE_ME_jwt_secret_at_least_32_characters
JWT_REFRESH_SECRET=CHANGE_ME_jwt_refresh_secret_32_chars
SESSION_SECRET=CHANGE_ME_session_secret_32_chars

# CORS
CORS_ORIGINS=http://localhost:3000,http://localhost:5173`);

  if (options.database === 'postgresql' || options.database === 'both') {
    const dbName = options.projectName.toLowerCase().replace(/[^a-z0-9]/g, '_');
    sections.push(`
# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=CHANGE_ME_postgres_password
DB_NAME=${dbName}_db`);
  }

  if (options.database === 'mongodb' || options.database === 'both') {
    const dbName = options.projectName.toLowerCase().replace(/[^a-z0-9]/g, '_');
    sections.push(`
# MongoDB
MONGODB_URI=mongodb://mongo:CHANGE_ME_mongo_password@localhost:27017/${dbName}_db?authSource=admin`);
  }

  sections.push(`
# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=CHANGE_ME_redis_password
REDIS_URL=redis://:\${REDIS_PASSWORD}@\${REDIS_HOST}:\${REDIS_PORT}`);

  if (options.messageBroker === 'kafka') {
    sections.push(`
# Kafka
KAFKA_BROKERS=localhost:9092
KAFKA_CLIENT_ID=${options.projectName.toLowerCase()}-client
KAFKA_GROUP_ID=${options.projectName.toLowerCase()}-group`);
  }

  if (options.messageBroker === 'rabbitmq') {
    sections.push(`
# RabbitMQ
RABBITMQ_HOST=localhost
RABBITMQ_PORT=5672
RABBITMQ_USER=rabbitmq
RABBITMQ_PASSWORD=CHANGE_ME_rabbitmq_password
RABBITMQ_VHOST=/`);
  }

  if (options.searchEngine === 'meilisearch') {
    sections.push(`
# Meilisearch
MEILISEARCH_HOST=localhost
MEILISEARCH_PORT=7700
MEILISEARCH_API_KEY=CHANGE_ME_meilisearch_master_key`);
  }

  if (options.features.graphql) {
    sections.push(`
# GraphQL
GRAPHQL_ENABLED=true
GRAPHQL_PLAYGROUND=true`);
  }

  if (options.features.websocket) {
    sections.push(`
# WebSocket
WEBSOCKET_ENABLED=true
WEBSOCKET_PATH=/socket.io`);
  }

  if (options.features.queue) {
    sections.push(`
# Queue (BullMQ)
QUEUE_ENABLED=true
BULL_BOARD_ENABLED=true
BULL_BOARD_PATH=/admin/queues`);
  }

  if (options.features.featureFlags) {
    sections.push(`
# Feature Flags
FEATURE_FLAGS_ENABLED=true`);
  }

  if (options.features.storage) {
    sections.push(`
# Storage (S3)
S3_BUCKET=CHANGE_ME_bucket_name
S3_REGION=eu-central-1
S3_ACCESS_KEY_ID=CHANGE_ME
S3_SECRET_ACCESS_KEY=CHANGE_ME`);
  }

  if (options.features.email) {
    sections.push(`
# Email (Resend)
RESEND_API_KEY=CHANGE_ME_resend_api_key
EMAIL_FROM=noreply@example.com`);
  }

  if (options.features.ai) {
    sections.push(`
# AI (OpenAI)
OPENAI_API_KEY=CHANGE_ME_openai_api_key`);
  }

  sections.push(`
# Observability
LOG_LEVEL=debug
METRICS_ENABLED=true
METRICS_PATH=/metrics
HEALTH_CHECK_PATH=/health
`);

  return sections.join('\n');
}

function generateDockerCompose(options: DockerComposeOptions): string {
  const services: string[] = [];
  const volumes: string[] = [];
  const projectSlug = options.projectName.toLowerCase().replace(/[^a-z0-9]/g, '-');

  const header = `# ============================================
# ${options.projectName.toUpperCase()} - Docker Compose
# ============================================
# Generated by: pnpm start:wizard
# Usage: docker-compose up -d
# ============================================

services:`;

  if (options.database === 'postgresql' || options.database === 'both') {
    services.push(`
  postgres:
    image: postgres:16-alpine
    container_name: ${projectSlug}-postgres
    restart: unless-stopped
    environment:
      POSTGRES_USER: \${POSTGRES_USER:-postgres}
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD:-postgres}
      POSTGRES_DB: \${POSTGRES_DB:-${projectSlug}_db}
    ports:
      - "\${POSTGRES_PORT:-5432}:5432"
    volumes:
      - postgres-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - app-network`);
    volumes.push('  postgres-data:');
  }

  if (options.database === 'mongodb' || options.database === 'both') {
    services.push(`
  mongodb:
    image: mongo:7
    container_name: ${projectSlug}-mongodb
    restart: unless-stopped
    environment:
      MONGO_INITDB_ROOT_USERNAME: \${MONGO_USER:-mongo}
      MONGO_INITDB_ROOT_PASSWORD: \${MONGO_PASSWORD:-mongo}
    ports:
      - "\${MONGO_PORT:-27017}:27017"
    volumes:
      - mongodb-data:/data/db
    networks:
      - app-network`);
    volumes.push('  mongodb-data:');
  }

  services.push(`
  redis:
    image: redis:7-alpine
    container_name: ${projectSlug}-redis
    restart: unless-stopped
    command: redis-server --requirepass \${REDIS_PASSWORD:-redis}
    ports:
      - "\${REDIS_PORT:-6379}:6379"
    volumes:
      - redis-data:/data
    networks:
      - app-network`);
  volumes.push('  redis-data:');

  if (options.messageBroker === 'kafka') {
    services.push(`
  zookeeper:
    image: confluentinc/cp-zookeeper:7.5.0
    container_name: ${projectSlug}-zookeeper
    environment:
      ZOOKEEPER_CLIENT_PORT: 2181
    networks:
      - app-network

  kafka:
    image: confluentinc/cp-kafka:7.5.0
    container_name: ${projectSlug}-kafka
    depends_on:
      - zookeeper
    environment:
      KAFKA_BROKER_ID: 1
      KAFKA_ZOOKEEPER_CONNECT: zookeeper:2181
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://kafka:29092,PLAINTEXT_HOST://localhost:9092
      KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: PLAINTEXT:PLAINTEXT,PLAINTEXT_HOST:PLAINTEXT
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1
    ports:
      - "9092:9092"
    networks:
      - app-network`);
    volumes.push('  kafka-data:');
  }

  if (options.messageBroker === 'rabbitmq') {
    services.push(`
  rabbitmq:
    image: rabbitmq:3-management-alpine
    container_name: ${projectSlug}-rabbitmq
    environment:
      RABBITMQ_DEFAULT_USER: \${RABBITMQ_USER:-rabbitmq}
      RABBITMQ_DEFAULT_PASS: \${RABBITMQ_PASSWORD:-rabbitmq}
    ports:
      - "\${RABBITMQ_PORT:-5672}:5672"
      - "15672:15672"
    volumes:
      - rabbitmq-data:/var/lib/rabbitmq
    networks:
      - app-network`);
    volumes.push('  rabbitmq-data:');
  }

  if (options.searchEngine === 'meilisearch') {
    services.push(`
  meilisearch:
    image: getmeili/meilisearch:v1.6
    container_name: ${projectSlug}-meilisearch
    environment:
      MEILI_MASTER_KEY: \${MEILISEARCH_API_KEY:-masterKey}
    ports:
      - "7700:7700"
    volumes:
      - meilisearch-data:/meili_data
    networks:
      - app-network`);
    volumes.push('  meilisearch-data:');
  }

  if (options.features.observability) {
    services.push(`
  prometheus:
    image: prom/prometheus:v2.47.0
    container_name: ${projectSlug}-prometheus
    ports:
      - "9090:9090"
    volumes:
      - ./config/observability/prometheus/prometheus.yml:/etc/prometheus/prometheus.yml:ro
      - prometheus-data:/prometheus
    networks:
      - app-network

  grafana:
    image: grafana/grafana:10.1.0
    container_name: ${projectSlug}-grafana
    environment:
      GF_SECURITY_ADMIN_USER: admin
      GF_SECURITY_ADMIN_PASSWORD: admin
    ports:
      - "3001:3000"
    volumes:
      - ./config/observability/grafana/provisioning:/etc/grafana/provisioning:ro
      - grafana-data:/var/lib/grafana
    depends_on:
      - prometheus
    networks:
      - app-network`);
    volumes.push('  prometheus-data:');
    volumes.push('  grafana-data:');
  }

  const volumesSection = volumes.length > 0 ? `\nvolumes:\n${volumes.join('\n')}` : '';

  return (
    header +
    services.join('') +
    volumesSection +
    `
networks:
  app-network:
    driver: bridge
`
  );
}

// ============================================
// Cleanup & Scaffold Helpers
// ============================================

const TEMPLATE_DIR_MAP: Record<string, string> = {
  api: 'packages/backend/api-template',
  nextjs: 'packages/frontend/nextjs-template',
  dashboard: 'packages/frontend/dashboard-template',
  'react-vite': 'packages/frontend/react-vite-template',
  expo: 'packages/mobile/expo-template',
};

const ALL_TEMPLATE_KEYS = Object.keys(TEMPLATE_DIR_MAP);

/**
 * Recursively walk a directory yielding file paths.
 * Skips node_modules, dist, .git directories.
 */
function walkDir(dir: string): string[] {
  const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.next', '.expo']);
  const results: string[] = [];

  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (SKIP_DIRS.has(entry.name)) continue;
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        results.push(...walkDir(fullPath));
      } else {
        results.push(fullPath);
      }
    }
  } catch {
    // directory may not exist, ignore
  }

  return results;
}

/**
 * Rename the package scope across all relevant files in the project.
 * e.g. @boilerplate/ -> @myapp/
 */
function renameScope(rootDir: string, oldScope: string, newScope: string): void {
  if (oldScope === newScope) return;

  const oldPrefix = `@${oldScope}/`;
  const newPrefix = `@${newScope}/`;

  const EXTENSIONS = new Set(['.json', '.ts', '.tsx', '.yaml', '.yml', '.js', '.mjs', '.cjs']);

  const files = walkDir(rootDir).filter((f) => {
    const ext = path.extname(f);
    return EXTENSIONS.has(ext);
  });

  let renamedCount = 0;
  for (const filePath of files) {
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      if (content.includes(oldPrefix)) {
        const updated = content.split(oldPrefix).join(newPrefix);
        fs.writeFileSync(filePath, updated, 'utf-8');
        renamedCount++;
      }
    } catch {
      // skip files that can't be read/written
    }
  }

  console.log(
    `  ${colors.dim}Renamed scope in ${renamedCount} file(s): ${oldPrefix} -> ${newPrefix}${colors.reset}`,
  );
}

/**
 * Remove template directories that were not selected.
 * Also cleans up related shared packages if all templates of a category are removed.
 */
function removeTemplates(rootDir: string, templatesToRemove: string[]): void {
  const removedDirs: string[] = [];
  let allFrontendRemoved = true;

  // Check if any frontend template survives
  const frontendKeys = ['nextjs', 'dashboard', 'react-vite'];
  for (const key of frontendKeys) {
    if (!templatesToRemove.includes(key)) {
      allFrontendRemoved = false;
      break;
    }
  }

  const expoRemoved = templatesToRemove.includes('expo');

  for (const key of templatesToRemove) {
    const relDir = TEMPLATE_DIR_MAP[key];
    if (!relDir) continue;
    const absDir = path.join(rootDir, relDir);
    try {
      if (fs.existsSync(absDir)) {
        fs.rmSync(absDir, { recursive: true, force: true });
        removedDirs.push(relDir);
        console.log(`  ${colors.dim}Removed: ${relDir}${colors.reset}`);
      }
    } catch {
      console.log(`  ${colors.yellow}Could not remove: ${relDir}${colors.reset}`);
    }
  }

  // If all frontend templates removed, also remove shared/frontend
  if (allFrontendRemoved) {
    const sharedFrontend = path.join(rootDir, 'packages/shared/frontend');
    try {
      if (fs.existsSync(sharedFrontend)) {
        fs.rmSync(sharedFrontend, { recursive: true, force: true });
        removedDirs.push('packages/shared/frontend');
        console.log(
          `  ${colors.dim}Removed: packages/shared/frontend (no frontend templates)${colors.reset}`,
        );
      }
    } catch {
      // ignore
    }
  }

  // If expo removed, also remove shared/mobile
  if (expoRemoved) {
    const sharedMobile = path.join(rootDir, 'packages/shared/mobile');
    try {
      if (fs.existsSync(sharedMobile)) {
        fs.rmSync(sharedMobile, { recursive: true, force: true });
        removedDirs.push('packages/shared/mobile');
        console.log(`  ${colors.dim}Removed: packages/shared/mobile (expo removed)${colors.reset}`);
      }
    } catch {
      // ignore
    }
  }

  console.log(`  ${colors.dim}Total directories removed: ${removedDirs.length}${colors.reset}`);
}

/**
 * Feature name -> shared-backend directory name mapping.
 */
const FEATURE_TO_DIR_MAP: Record<string, string> = {
  graphql: 'graphql',
  websocket: 'websocket',
  queue: 'queue',
  featureFlags: 'feature-flags',
  abTesting: 'ab-testing',
  storage: 'storage',
  ai: 'ai',
};

/**
 * Feature name -> tsup entry key mapping.
 */
const FEATURE_TO_TSUP_KEY: Record<string, string> = {
  graphql: "'graphql/index'",
  websocket: "'websocket/index'",
  queue: "'queue/index'",
  featureFlags: "'feature-flags/index'",
  abTesting: "'ab-testing/index'",
  storage: "'storage/index'",
  ai: "'ai/index'",
  messaging: "'messaging/index'",
};

/**
 * Remove a tsup entry key from tsup.config.ts content.
 * Matches lines like:    'feature/index': 'src/feature/index.ts',
 */
function removeTsupEntry(content: string, entryKey: string): string {
  // Match the line containing the entry key and trailing comma/newline
  const escapedKey = entryKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`\\s*${escapedKey}:\\s*'[^']*',?\\n?`, 'g');
  return content.replace(regex, '\n');
}

/**
 * Remove an export section from index.ts that has a specific comment header.
 * Matches patterns like:
 *   // ============================================
 *   // Feature Name
 *   // ============================================
 *   export * from './feature';
 *   (or NOTE comment blocks)
 */
function removeIndexSection(content: string, sectionTitle: string): string {
  // Match the full section block including the separator comments and any content until the next section
  const escapedTitle = sectionTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`\\n// =+\\n// ${escapedTitle}[\\s\\S]*?(?=\\n// =+\\n// [^=]|$)`, 'g');
  return content.replace(regex, '');
}

/**
 * Remove unused modules from shared-backend based on selected features.
 */
function removeUnusedModules(
  rootDir: string,
  options: {
    messageBroker: string;
    features: Record<string, boolean>;
  },
): void {
  const sharedBackendSrc = path.join(rootDir, 'packages/shared/backend/src');
  const tsupConfigPath = path.join(rootDir, 'packages/shared/backend/tsup.config.ts');
  const indexPath = path.join(rootDir, 'packages/shared/backend/src/index.ts');

  // Read tsup and index files
  let tsupContent = '';
  let indexContent = '';
  try {
    tsupContent = fs.readFileSync(tsupConfigPath, 'utf-8');
  } catch {
    console.log(
      `  ${colors.yellow}Could not read tsup.config.ts, skipping tsup cleanup${colors.reset}`,
    );
  }
  try {
    indexContent = fs.readFileSync(indexPath, 'utf-8');
  } catch {
    console.log(`  ${colors.yellow}Could not read index.ts, skipping index cleanup${colors.reset}`);
  }

  const removedModules: string[] = [];

  // Messaging removal
  if (options.messageBroker === 'none') {
    const messagingDir = path.join(sharedBackendSrc, 'messaging');
    try {
      if (fs.existsSync(messagingDir)) {
        fs.rmSync(messagingDir, { recursive: true, force: true });
        removedModules.push('messaging');
      }
    } catch {
      /* ignore */
    }

    if (tsupContent) {
      tsupContent = removeTsupEntry(tsupContent, FEATURE_TO_TSUP_KEY['messaging']);
    }
    if (indexContent) {
      indexContent = removeIndexSection(indexContent, 'Messaging');
    }
  }

  // Feature-based removals
  const featureToSectionTitle: Record<string, string> = {
    graphql: 'GraphQL (Apollo Server)',
    websocket: 'WebSocket (Socket.io)',
    queue: 'Queue (Background Jobs)',
    featureFlags: 'Feature Flags',
    abTesting: 'A/B Testing',
    storage: 'Storage (S3, Upload)',
    ai: 'AI (Vector Store, Embeddings, RAG, Agents)',
  };

  for (const [featureKey, dirName] of Object.entries(FEATURE_TO_DIR_MAP)) {
    if (options.features[featureKey]) continue; // feature is enabled, skip

    const featureDir = path.join(sharedBackendSrc, dirName);
    try {
      if (fs.existsSync(featureDir)) {
        fs.rmSync(featureDir, { recursive: true, force: true });
        removedModules.push(dirName);
      }
    } catch {
      /* ignore */
    }

    const tsupKey = FEATURE_TO_TSUP_KEY[featureKey];
    if (tsupContent && tsupKey) {
      tsupContent = removeTsupEntry(tsupContent, tsupKey);
    }

    const sectionTitle = featureToSectionTitle[featureKey];
    if (indexContent && sectionTitle) {
      indexContent = removeIndexSection(indexContent, sectionTitle);
    }
  }

  // Write back modified files
  if (tsupContent) {
    try {
      fs.writeFileSync(tsupConfigPath, tsupContent, 'utf-8');
    } catch {
      console.log(`  ${colors.yellow}Could not write tsup.config.ts${colors.reset}`);
    }
  }
  if (indexContent) {
    try {
      fs.writeFileSync(indexPath, indexContent, 'utf-8');
    } catch {
      console.log(`  ${colors.yellow}Could not write index.ts${colors.reset}`);
    }
  }

  if (removedModules.length > 0) {
    console.log(`  ${colors.dim}Removed modules: ${removedModules.join(', ')}${colors.reset}`);
  } else {
    console.log(`  ${colors.dim}No modules to remove${colors.reset}`);
  }
}

// ============================================
// Main Wizard
// ============================================

async function main(): Promise<void> {
  const cli = new CLI();
  const rootDir = path.resolve(__dirname, '..');

  console.log('\n');
  console.log(
    `${colors.cyan}${colors.bold}  ╔══════════════════════════════════════════════════╗${colors.reset}`,
  );
  console.log(
    `${colors.cyan}${colors.bold}  ║                                                  ║${colors.reset}`,
  );
  console.log(
    `${colors.cyan}${colors.bold}  ║   ${colors.magenta}${symbols.star} Boilerplate Setup Wizard ${symbols.star}${colors.cyan}               ║${colors.reset}`,
  );
  console.log(
    `${colors.cyan}${colors.bold}  ║                                                  ║${colors.reset}`,
  );
  console.log(
    `${colors.cyan}${colors.bold}  ║   ${colors.dim}Configure your project in minutes${colors.cyan}            ║${colors.reset}`,
  );
  console.log(
    `${colors.cyan}${colors.bold}  ║                                                  ║${colors.reset}`,
  );
  console.log(
    `${colors.cyan}${colors.bold}  ╚══════════════════════════════════════════════════╝${colors.reset}`,
  );
  console.log('\n');

  try {
    // Quick setup mode
    const setupMode = await cli.select<'custom' | 'keep-all'>('Quick setup mode?', [
      { value: 'custom', label: 'Custom (choose what you need)' },
      { value: 'keep-all', label: 'Keep everything as-is (only rename scope)' },
    ]);

    // Project Name
    const projectName = await cli.prompt('What is your project name', 'my-awesome-app');

    // Defaults for keep-all mode
    let database: 'postgresql' | 'mongodb' | 'both' = 'both';
    let messageBroker: 'kafka' | 'rabbitmq' | 'none' = 'kafka';
    let searchEngine: 'meilisearch' | 'tsvector' | 'none' = 'meilisearch';
    let selectedFeatures: string[] = [
      'graphql',
      'websocket',
      'queue',
      'featureFlags',
      'abTesting',
      'storage',
      'email',
      'ai',
    ];
    let features = {
      graphql: true,
      websocket: true,
      queue: true,
      featureFlags: true,
      abTesting: true,
      storage: true,
      email: true,
      ai: true,
    };
    let ports = { api: 4000, web: 3000 };
    let observability = true;
    let selectedTemplates: string[] = [...ALL_TEMPLATE_KEYS];

    if (setupMode === 'custom') {
      // Database Selection
      database = await cli.select<'postgresql' | 'mongodb' | 'both'>(
        'Which database(s) will you use?',
        [
          { value: 'postgresql', label: 'PostgreSQL (recommended for relational data)' },
          { value: 'mongodb', label: 'MongoDB (for document-based data)' },
          { value: 'both', label: 'Both PostgreSQL and MongoDB' },
        ],
      );

      // Message Broker
      messageBroker = await cli.select<'kafka' | 'rabbitmq' | 'none'>('Which message broker?', [
        { value: 'none', label: 'None (start simple)' },
        { value: 'kafka', label: 'Kafka (high throughput, event streaming)' },
        { value: 'rabbitmq', label: 'RabbitMQ (traditional message queue)' },
      ]);

      // Search Engine
      searchEngine = await cli.select<'meilisearch' | 'tsvector' | 'none'>(
        'Search engine preference?',
        [
          { value: 'tsvector', label: 'PostgreSQL tsvector (built-in, no extra service)' },
          { value: 'meilisearch', label: 'Meilisearch (typo-tolerant, fast)' },
          { value: 'none', label: 'None' },
        ],
      );

      // Features
      console.log('\n');
      selectedFeatures = await cli.multiSelect('Which features do you need?', [
        { value: 'graphql', label: 'GraphQL (Apollo Server)', default: false },
        { value: 'websocket', label: 'WebSocket (Socket.io)', default: false },
        { value: 'queue', label: 'Background Jobs (BullMQ)', default: true },
        { value: 'featureFlags', label: 'Feature Flags', default: true },
        { value: 'abTesting', label: 'A/B Testing', default: false },
        { value: 'storage', label: 'File Storage (S3)', default: false },
        { value: 'email', label: 'Email Service (Resend)', default: true },
        { value: 'ai', label: 'AI Integration (OpenAI)', default: false },
      ]);

      features = {
        graphql: selectedFeatures.includes('graphql'),
        websocket: selectedFeatures.includes('websocket'),
        queue: selectedFeatures.includes('queue'),
        featureFlags: selectedFeatures.includes('featureFlags'),
        abTesting: selectedFeatures.includes('abTesting'),
        storage: selectedFeatures.includes('storage'),
        email: selectedFeatures.includes('email'),
        ai: selectedFeatures.includes('ai'),
      };

      // Template selection
      selectedTemplates = await cli.multiSelect('Which templates do you need?', [
        { value: 'api', label: 'API Backend (Express + TypeORM)', default: true },
        { value: 'nextjs', label: 'Next.js Frontend (SSR + Tailwind)', default: false },
        { value: 'dashboard', label: 'Dashboard (MUI + Admin Panel)', default: false },
        { value: 'react-vite', label: 'React Vite (CSR SPA)', default: false },
        { value: 'expo', label: 'Expo Mobile (React Native)', default: false },
      ]);

      // Ports
      const apiPortStr = await cli.prompt('API server port', '4000');
      const webPortStr = await cli.prompt('Web app port', '3000');
      ports = {
        api: parseInt(apiPortStr, 10) || 4000,
        web: parseInt(webPortStr, 10) || 3000,
      };

      // Observability
      observability = await cli.confirm('Include observability stack (Prometheus, Grafana)?', true);
    }

    // Scope rename (always asked)
    const newScope = await cli.prompt('Package scope name', '@boilerplate');
    const scopeName = newScope.replace(/^@/, '');

    // Compute templates to remove
    const templatesToRemove = ALL_TEMPLATE_KEYS.filter((key) => !selectedTemplates.includes(key));

    // Confirm
    cli.box('Configuration Summary', [
      `Project: ${colors.bold}${projectName}${colors.reset}`,
      `Scope: ${colors.bold}@${scopeName}${colors.reset}`,
      `Database: ${colors.bold}${database}${colors.reset}`,
      `Broker: ${colors.bold}${messageBroker}${colors.reset}`,
      `Search: ${colors.bold}${searchEngine}${colors.reset}`,
      `Features: ${colors.bold}${selectedFeatures.join(', ') || 'none'}${colors.reset}`,
      `Templates: ${colors.bold}${selectedTemplates.join(', ')}${colors.reset}`,
      `Ports: API=${ports.api}, Web=${ports.web}`,
      `Observability: ${observability ? 'Yes' : 'No'}`,
    ]);

    console.log('\n');
    const proceed = await cli.confirm('Generate configuration files?', true);

    if (!proceed) {
      console.log(`\n${colors.yellow}Setup cancelled.${colors.reset}\n`);
      cli.close();
      return;
    }

    // Generate files
    console.log('\n');
    const spinner = cli.spinner('Generating configuration files...');

    // Generate .env.example
    const envOptions: EnvTemplateOptions = {
      projectName,
      database,
      messageBroker,
      searchEngine,
      features,
      ports,
    };
    const envContent = generateEnvTemplate(envOptions);
    const envPath = path.join(rootDir, '.env.example.generated');
    fs.writeFileSync(envPath, envContent, 'utf-8');

    // Generate docker-compose.yml
    const dockerOptions: DockerComposeOptions = {
      projectName,
      database,
      messageBroker,
      searchEngine,
      features: {
        queue: features.queue,
        observability,
      },
    };
    const dockerContent = generateDockerCompose(dockerOptions);
    const dockerPath = path.join(rootDir, 'docker-compose.generated.yml');
    fs.writeFileSync(dockerPath, dockerContent, 'utf-8');

    spinner.stop(true, 'Configuration files generated successfully!');

    // Apply scope rename
    if (scopeName !== 'boilerplate') {
      const renameSpin = cli.spinner('Renaming package scope...');
      renameScope(rootDir, 'boilerplate', scopeName);
      renameSpin.stop(true, 'Package scope renamed');
    }

    // Remove unused templates
    if (templatesToRemove.length > 0) {
      const removeSpin = cli.spinner('Removing unused templates...');
      removeTemplates(rootDir, templatesToRemove);
      removeSpin.stop(true, `Removed ${templatesToRemove.length} template(s)`);
    }

    // Remove unused modules
    const moduleSpin = cli.spinner('Cleaning up unused modules...');
    removeUnusedModules(rootDir, { messageBroker, features });
    moduleSpin.stop(true, 'Unused modules cleaned up');

    // Next steps
    console.log('\n');
    console.log(`${colors.green}${colors.bold}${symbols.check} Setup Complete!${colors.reset}`);
    console.log('\n');
    console.log(`${colors.cyan}Generated files:${colors.reset}`);
    console.log(`  ${symbols.bullet} ${colors.dim}${envPath}${colors.reset}`);
    console.log(`  ${symbols.bullet} ${colors.dim}${dockerPath}${colors.reset}`);
    console.log('\n');
    console.log(`${colors.cyan}Next steps:${colors.reset}`);
    console.log(`  ${colors.yellow}1.${colors.reset} Review and rename the generated files:`);
    console.log(`     ${colors.dim}mv .env.example.generated .env${colors.reset}`);
    console.log(
      `     ${colors.dim}mv docker-compose.generated.yml docker-compose.yml${colors.reset}`,
    );
    console.log(
      `  ${colors.yellow}2.${colors.reset} Update the placeholder values (CHANGE_ME_...)`,
    );
    console.log(`  ${colors.yellow}3.${colors.reset} Start the services:`);
    console.log(`     ${colors.dim}docker-compose up -d${colors.reset}`);
    console.log(`  ${colors.yellow}4.${colors.reset} Install dependencies and run:`);
    console.log(`     ${colors.dim}pnpm install${colors.reset}`);
    console.log(`     ${colors.dim}pnpm dev${colors.reset}`);
    console.log('\n');
    console.log(`${colors.cyan}Documentation:${colors.reset}`);
    console.log(`  ${symbols.arrow} ${colors.dim}docs/GETTING_STARTED.md${colors.reset}`);
    console.log(`  ${symbols.arrow} ${colors.dim}docs/runbook/README.md${colors.reset}`);
    console.log('\n');

    cli.close();
  } catch (error) {
    console.error(`\n${colors.red}Error: ${error}${colors.reset}\n`);
    cli.close();
    process.exit(1);
  }
}

// Run
main().catch(console.error);
