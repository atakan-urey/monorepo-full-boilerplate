import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { extname } from 'node:path';

const profile = process.env.ECC_HOOK_PROFILE || 'standard';
if (profile === 'minimal') process.exit(0);

const EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx']);

try {
  const input = JSON.parse(readFileSync('/dev/stdin', 'utf8'));
  const filePath = input.tool_input?.file_path;

  if (!filePath || !EXTENSIONS.has(extname(filePath))) process.exit(0);

  execSync(`npx prettier --write "${filePath}"`, {
    stdio: ['pipe', 'pipe', 'pipe'],
    timeout: 4000,
  });
} catch {
  // Non-blocking — never fail the tool call
}
