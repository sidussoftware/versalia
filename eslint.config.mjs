import astro from 'eslint-plugin-astro';
import { defineConfig, globalIgnores } from 'eslint/config';
import ts from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['dist', '.astro', '.superpowers', 'site', 'build.js', 'test.js']),
  ts.configs.recommended,
  astro.configs.recommended,
);
