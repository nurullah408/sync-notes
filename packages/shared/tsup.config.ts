import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  // CJS for apps/api (NestJS compiles to CommonJS), ESM for apps/web (Vite).
  format: ['cjs', 'esm'],
  target: 'es2023',
  // No .d.ts: consumers read types straight from src/ (see package.json).
  dts: false,
  sourcemap: true,
  clean: true,
  // Inline the two validator functions we use instead of the whole library,
  // so the web bundle doesn't pull in all of `validator`.
  noExternal: ['validator'],
});
