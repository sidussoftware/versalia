import { expect, it } from 'vitest';
import { LANGS } from '../../shared/languages';
import { convert } from './logic';
import { TEXT_CASE } from './texts';

it.each(LANGS)('shows the title case button in title case: %s', (lang) => {
  const label = TEXT_CASE[lang].cases.titleCase;
  expect(convert('titleCase', label, lang)).toBe(label);
});
