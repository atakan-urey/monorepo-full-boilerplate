import { defineConfig } from 'tsup';

export default defineConfig({
  entry: [
    'src/index.ts',
    'src/date/index.ts',
    'src/object/index.ts',
    'src/string/index.ts',
    'src/function/index.ts',
    'src/format/index.ts',
    'src/parse/index.ts',
    'src/validation/index.ts',
    'src/id/index.ts',
  ],
  format: ['cjs', 'esm'],
  dts: true,
  clean: true,
  sourcemap: true,
  splitting: false,
  treeshake: true,
});
