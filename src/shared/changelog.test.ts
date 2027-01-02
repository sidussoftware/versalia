import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// The section becomes the notes of the release: see .github/workflows/ci.yml.
it('describes the current version in the changelog', () => {
  const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
  expect(version).toMatch(/^\d+\.\d+\.\d+$/);
  const section = readFileSync('CHANGELOG.md', 'utf8').split(/^(?=## )/m)[1];
  expect(section.split('\n')[0]).toMatch(new RegExp(`^## \\[${version}\\] - \\d{4}-\\d\\d-\\d\\d$`));
  expect(section).toMatch(/^- \S/m);
});
