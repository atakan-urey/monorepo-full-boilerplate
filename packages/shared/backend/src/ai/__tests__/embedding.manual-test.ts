/**
 * Manual Test Script for Embedding Service
 *
 * Run with: npx tsx src/ai/__tests__/embedding.manual-test.ts
 *
 * Set OPENAI_API_KEY environment variable to run integration tests
 */

import {
  cosineSimilarity,
  euclideanDistance,
  normalizeVector,
  chunkText,
  estimateTokenCount,
  getModelDimensions,
  createOpenAIEmbedding,
} from '../embeddings';

// Test helper
function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`FAILED: ${message}`);
  }
  console.log(`✓ ${message}`);
}

function assertClose(a: number, b: number, tolerance: number, message: string): void {
  if (Math.abs(a - b) > tolerance) {
    throw new Error(`FAILED: ${message} (expected ${b}, got ${a})`);
  }
  console.log(`✓ ${message}`);
}

async function runTests(): Promise<void> {
  console.log('\n=== Unit Tests ===\n');

  // Test cosineSimilarity
  console.log('Testing cosineSimilarity...');
  assertClose(cosineSimilarity([1, 2, 3], [1, 2, 3]), 1, 0.0001, 'Identical vectors = 1');
  assertClose(cosineSimilarity([1, 0, 0], [0, 1, 0]), 0, 0.0001, 'Orthogonal vectors = 0');
  assertClose(cosineSimilarity([1, 2, 3], [-1, -2, -3]), -1, 0.0001, 'Opposite vectors = -1');

  // Test euclideanDistance
  console.log('\nTesting euclideanDistance...');
  assertClose(euclideanDistance([1, 2, 3], [1, 2, 3]), 0, 0.0001, 'Identical vectors = 0 distance');
  assertClose(euclideanDistance([0, 0], [3, 4]), 5, 0.0001, '3-4-5 triangle = 5');

  // Test normalizeVector
  console.log('\nTesting normalizeVector...');
  const normalized = normalizeVector([3, 4]);
  const magnitude = Math.sqrt(normalized.reduce((sum, val) => sum + val * val, 0));
  assertClose(magnitude, 1, 0.0001, 'Normalized vector has magnitude 1');

  // Test chunkText
  console.log('\nTesting chunkText...');
  const shortChunks = chunkText('Hello world');
  assert(shortChunks.length === 1, 'Short text is not chunked');

  const longText = 'A'.repeat(40000);
  const longChunks = chunkText(longText, { maxTokens: 2000 });
  assert(longChunks.length > 1, 'Long text is chunked');

  // Test estimateTokenCount
  console.log('\nTesting estimateTokenCount...');
  const tokens = estimateTokenCount('Hello world'); // 11 chars
  assert(tokens >= 2 && tokens <= 4, 'Token estimate is reasonable');

  // Test getModelDimensions
  console.log('\nTesting getModelDimensions...');
  assert(getModelDimensions('text-embedding-3-small') === 1536, 'text-embedding-3-small = 1536');
  assert(getModelDimensions('text-embedding-3-large') === 3072, 'text-embedding-3-large = 3072');
  assert(getModelDimensions('unknown-model') === 1536, 'Unknown model defaults to 1536');

  console.log('\n=== Unit Tests Passed ===\n');

  // Integration tests (require API key)
  const apiKey = process.env['OPENAI_API_KEY'];

  if (!apiKey) {
    console.log('=== Skipping Integration Tests ===');
    console.log('Set OPENAI_API_KEY to run integration tests\n');
    return;
  }

  console.log('=== Integration Tests ===\n');

  const embedder = createOpenAIEmbedding({
    apiKey,
    model: 'text-embedding-3-small',
  });

  // Test single embedding
  console.log('Testing single embedding...');
  const singleEmbed = await embedder.embed('Hello world');
  assert(Array.isArray(singleEmbed), 'Embedding is an array');
  assert(singleEmbed.length === 1536, 'Embedding has 1536 dimensions');
  assert(
    singleEmbed.every((v) => typeof v === 'number'),
    'All values are numbers',
  );
  console.log('✓ Single embedding works');

  // Test batch embedding
  console.log('\nTesting batch embedding...');
  const batchResult = await embedder.embedBatch(['Hello', 'World', 'Test']);
  assert(batchResult.embeddings.length === 3, 'Batch returns 3 embeddings');
  assert(batchResult.model === 'text-embedding-3-small', 'Model is correct');
  assert(batchResult.usage !== undefined, 'Usage is returned');
  assert(batchResult.usage!.totalTokens > 0, 'Tokens were used');
  console.log(`✓ Batch embedding works (${batchResult.usage!.totalTokens} tokens)`);

  // Test similarity
  console.log('\nTesting similarity comparison...');
  const [embA, embB, embC] = await Promise.all([
    embedder.embed('I love programming'),
    embedder.embed('I enjoy coding'),
    embedder.embed('The weather is nice today'),
  ]);

  const simAB = embedder.cosineSimilarity(embA, embB);
  const simAC = embedder.cosineSimilarity(embA, embC);

  console.log(`  Similarity (programming/coding): ${simAB.toFixed(4)}`);
  console.log(`  Similarity (programming/weather): ${simAC.toFixed(4)}`);

  assert(simAB > simAC, 'Similar sentences have higher similarity');
  assert(simAB > 0.7, 'Related sentences have high similarity');
  console.log('✓ Similarity comparison works');

  // Test health check
  console.log('\nTesting health check...');
  const isHealthy = await embedder.healthCheck();
  assert(isHealthy, 'Health check passes');
  console.log('✓ Health check works');

  console.log('\n=== Integration Tests Passed ===\n');
}

// Run tests
runTests()
  .then(() => {
    console.log('All tests completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\nTest failed:', error.message);
    process.exit(1);
  });
