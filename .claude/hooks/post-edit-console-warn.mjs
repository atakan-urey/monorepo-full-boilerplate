import { readFileSync } from 'node:fs';
import { extname } from 'node:path';

// Runs in all profiles (minimal, standard, strict)
const EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx']);

try {
  const input = JSON.parse(readFileSync('/dev/stdin', 'utf8'));
  const filePath = input.tool_input?.file_path;

  if (!filePath || !EXTENSIONS.has(extname(filePath))) process.exit(0);

  const content = readFileSync(filePath, 'utf8');
  const lines = content.split('\n');
  const matches = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Match console.log but not console.warn/error/info/debug
    if (/\bconsole\.log\b/.test(line) && !line.trimStart().startsWith('//')) {
      matches.push(`  L${i + 1}: ${line.trim()}`);
    }
  }

  if (matches.length > 0) {
    process.stderr.write(`\nconsole.log found in ${filePath}:\n${matches.slice(0, 5).join('\n')}\nRemove before commit.\n`);
  }
} catch {
  // Non-blocking
}
