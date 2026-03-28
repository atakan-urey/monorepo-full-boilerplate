import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { extname, dirname, join } from 'node:path';

const profile = process.env.ECC_HOOK_PROFILE || 'standard';
if (profile === 'minimal') process.exit(0);

const TS_EXTENSIONS = new Set(['.ts', '.tsx']);

try {
  const input = JSON.parse(readFileSync('/dev/stdin', 'utf8'));
  const filePath = input.tool_input?.file_path;

  if (!filePath || !TS_EXTENSIONS.has(extname(filePath))) process.exit(0);

  // Find nearest tsconfig.json
  let dir = dirname(filePath);
  let tsconfig = null;
  while (dir !== '/') {
    const candidate = join(dir, 'tsconfig.json');
    if (existsSync(candidate)) {
      tsconfig = candidate;
      break;
    }
    dir = dirname(dir);
  }

  if (!tsconfig) process.exit(0);

  execSync(`npx tsc --noEmit --project "${tsconfig}"`, {
    stdio: ['pipe', 'pipe', 'pipe'],
    timeout: 14000,
  });
} catch (err) {
  if (err.stderr) {
    const errors = err.stderr.toString().split('\n').filter(l => l.includes('error TS')).slice(0, 5);
    if (errors.length > 0) {
      process.stderr.write(`TypeCheck errors:\n${errors.join('\n')}\n`);
    }
  }
}
