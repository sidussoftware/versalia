import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it.each(['diff', 'toml-eslint-parser', 'eslint-visitor-keys'])(
  'publishes the licence of the installed %s',
  (library) => {
    expect(readFileSync(`public/licenses/${library}.txt`, 'utf8')).toBe(
      readFileSync(`node_modules/${library}/LICENSE`, 'utf8'),
    );
  },
);
