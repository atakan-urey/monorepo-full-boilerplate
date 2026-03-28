import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Runs in all profiles (minimal, standard, strict)
const __dirname = dirname(fileURLToPath(import.meta.url));
const COUNTER_FILE = join(__dirname, '.compact-counter');
const THRESHOLD = 40;

try {
  let count = 0;
  if (existsSync(COUNTER_FILE)) {
    count = parseInt(readFileSync(COUNTER_FILE, 'utf8'), 10) || 0;
  }

  count++;

  if (count >= THRESHOLD) {
    process.stderr.write(`\n~${THRESHOLD} edits since last compact. Consider /compact at the next logical boundary.\n`);
    count = 0;
  }

  writeFileSync(COUNTER_FILE, String(count));
} catch {
  // Non-blocking
}
