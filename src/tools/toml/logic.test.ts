import { getStaticTOMLValue, parseTOML } from 'toml-eslint-parser';
import { expect, it } from 'vitest';
import { layoutToml } from './logic';

const BEFORE = [
  '',
  '',
  '# title',
  'title="x"   # note',
  '',
  '',
  '',
  '[ server ]',
  '    host   =   "a = 1 # no"',
  '  ports=[ 8000,8001 ]',
  'list = [',
  '"a", # one',
  '      {x=1, y = 2},',
  '',
  '  # alone',
  '  [',
  '1],',
  '  ]',
  'm = [[',
  '1',
  '], [',
  '2',
  ']]',
  't = """',
  '  a = 1   ',
  '"""   ',
  'when = 1979-05-27 07:32:00',
  '  [[a.b]]',
  'k . j=1',
  '',
  '',
  '',
].join('\n');
const AFTER = [
  '# title',
  'title = "x"   # note',
  '',
  '[ server ]',
  'host = "a = 1 # no"',
  'ports = [ 8000,8001 ]',
  'list = [',
  '  "a", # one',
  '  {x = 1, y = 2},',
  '',
  '  # alone',
  '  [',
  '    1],',
  ']',
  'm = [[',
  '  1',
  '], [',
  '  2',
  ']]',
  't = """',
  '  a = 1   ',
  '"""',
  'when = 1979-05-27 07:32:00',
  '[[a.b]]',
  'k . j = 1',
  '',
].join('\n');

it('formats, and formatting twice changes nothing', () => {
  expect(layoutToml(BEFORE)).toEqual({ text: AFTER });
  expect(layoutToml(AFTER)).toEqual({ text: AFTER });
});

it.each([
  ['keeps a final line break once', 'a=1\n\n\n', 'a = 1\n'],
  ['adds no final line break', 'a=1', 'a = 1'],
  ['keeps a 0 at the very end', 'a=0', 'a = 0'],
  ['drops a byte order mark', '\ufeffa=1', 'a = 1'],
  ['accepts a text with only comments', ' # c', '# c'],
])('%s', (_, before, after) => {
  expect(layoutToml(before)).toEqual({ text: after });
});

it.each([
  ['name = John', 7],
  ['a = 1\nb = 2\na = 3', 12],
  ['[t]\na = 1\n\n[t]\n', 12],
  ['a = "C:\\Users"', 8],
  ['a: 1', 1],
  ['a = [1 2]', 7],
  ['a = [\n 1,\n', 10],
  ['a = "x', 6],
  ['d = 2024-02-30', 13],
  ['d = 2024-05-27 1', 15],
  ['a = 1 b = 2', 6],
  ['{"a":1}', 0],
  ['\ufeffa: 1', 2],
])('points at the mistake in %j', (text, error) => {
  expect(layoutToml(text)).toEqual({ error });
});

it('keeps the data', () => {
  let seed = 11;
  const random = (limit: number) => (seed = (seed * 16807) % 2147483647) % limit;
  const pick = (...from: string[]) => from[random(from.length)];
  const repeat = (count: number, make: (i: number) => string) => Array.from({ length: count }, (_, i) => make(i));
  const space = () => pick('', ' ', '\t', '   ');
  const lineEnd = () => space() + pick('', '', '# = [ "', '#') + '\n' + pick('', '', '\n\n\n', ' \n');
  const inside = () => pick('', ' ', lineEnd(), lineEnd() + space());
  const key = (i: number) => pick(`k${i}`, `"k ${i} # = ["`, `'k.${i}'`, `k${i} . x`, `k${i}.'y z'`, `${i}`);
  const SIMPLE = [
    ...['0', '1_000', '0xFF', '-1.50e+3', 'true', 'nan', '1979-05-27 07:32:00', '1979-05-27T07:32:00Z', '07:32:00'],
    ...['"a = 1 # \\" ["', "'C:\\x  '", '"""\n  a = 1  \n\n\n # b\n"""', "'''\n [x]  \n'''", '"""x""""', '""'],
  ];
  const value = (depth = 0): string => {
    const kind = random(depth > 2 ? 1 : 3);
    if (kind === 0) return pick(...SIMPLE);
    if (kind === 1)
      return `[${inside()}${repeat(random(4), () => value(depth + 1) + inside() + ',' + inside()).join('')}]`;
    return `{${inside()}${repeat(random(3), (i) => assign(i, depth + 1) + inside()).join(',')}}`;
  };
  const assign = (i: number, depth = 0): string => `${key(i)}${space()}=${space()}${value(depth)}`;
  const lines = (count: number) => repeat(count, (i) => space() + assign(i) + lineEnd()).join('');
  const read = (text: string) => getStaticTOMLValue(parseTOML(text));
  const content = (text: string) =>
    text
      .split('\n')
      .map((line) => line.replace(/[ \t]/g, ''))
      .filter(Boolean);

  for (let i = 0; i < 300; i++) {
    const tables = repeat(random(4), (n) => space() + pick(`[t${n}]`, `[[ t${n} ]]`, `[t${n}.'a b']`) + lineEnd());
    const whole = lineEnd() + lines(random(5)) + tables.map((table) => table + lines(random(4))).join('');
    const text = random(2) ? whole : whole.trimEnd();
    const result = layoutToml(text);
    if (!('text' in result)) throw new Error(`${JSON.stringify(result)} in ${JSON.stringify(text)}`);
    expect(read(result.text), text).toEqual(read(text));
    expect(content(result.text), text).toEqual(content(text));
    expect(layoutToml(result.text), text).toEqual(result);
  }
});

it('is fast on large texts', () => {
  const text = Array.from(
    { length: 8000 },
    (_, i) =>
      `[[package]]\nname = "pkg-${i}"\nversion = "1.${i}.0"\nsource = "registry+https://example.org/index"\n` +
      `checksum = "${'ab12'.repeat(16)}"\ndependencies = [\n "a-${i}",\n "b-${i}",\n]\n`,
  ).join('\n');
  const start = performance.now();
  expect('text' in layoutToml(text)).toBe(true);
  expect(performance.now() - start).toBeLessThan(2000);
});

it('says when a string is too long', () => {
  expect(layoutToml(`a = "${'x'.repeat(2_000_000)}"`)).toEqual({ tooLong: true });
});
