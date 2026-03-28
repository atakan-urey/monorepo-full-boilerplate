import { readFileSync } from 'node:fs';

// Runs in all profiles (minimal, standard, strict)
try {
  const input = JSON.parse(readFileSync('/dev/stdin', 'utf8'));
  const command = input.tool_input?.command || '';

  if (!/\bgit\s+push\b/.test(command)) process.exit(0);

  process.stderr.write(`\nPush checklist: pnpm build -> typecheck -> lint -> test passed?\n`);
} catch {
  // Non-blocking
}
