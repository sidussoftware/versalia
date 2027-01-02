import { expect, it } from 'vitest';
import { layoutJson } from './logic';

const SAMPLE = '{"z":1.50,"a":12345678901234567890,"a":"\\u00e9\\/","e":{ },"l":[\n],"n":[1E5,[-0]]}';
const FORMATTED = `{
  "z": 1.50,
  "a": 12345678901234567890,
  "a": "\\u00e9\\/",
  "e": {},
  "l": [],
  "n": [
    1E5,
    [
      -0
    ]
  ]
}`;

it('formats without changing the data', () => {
  expect(layoutJson(SAMPLE, 2)).toEqual({ text: FORMATTED });
  expect(layoutJson(FORMATTED, 2)).toEqual({ text: FORMATTED });
});

it('compacts', () => {
  expect(layoutJson(' { "a b" : [ 1 , "x  y" ] }\n', 0)).toEqual({ text: '{"a b":[1,"x  y"]}' });
});

it.each([
  ['{"a":1,}', 7],
  ['{"a" 1}', 5],
  ['[1 2]', 3],
  ['{"a":1', 6],
  ['{a:1}', 1],
  ["{'a':1}", 1],
  ['[01]', 1],
  ['{"a":"x\ny"}', 5],
  ['[1,2]]', 5],
  ['[1}', 2],
  ['{"a":tru}', 5],
  ['// c\n{}', 0],
  ['{} {}', 3],
  ['[,1]', 1],
  ['', 0],
  ['  ', 2],
])('points at the mistake in %j', (text, error) => {
  expect(layoutJson(text, 2)).toEqual({ error });
});

it('accepts exactly what JSON.parse accepts, and keeps the data', () => {
  let seed = 3;
  const random = (limit: number) => (seed = (seed * 16807) % 2147483647) % limit;
  const pick = (from: string[]) => from[random(from.length)];
  const list = (count: number, make: () => string, separator: string) =>
    Array.from({ length: count }, make).join(separator);
  const PIECES =
    '{ } [ ] , : "a" "\\u00e9" "\\x" "\t" 1 -0 01 1. 1e5 - .5 true nul null //c /*c*/ " \\ NaN 12345678901234567890'
      .split(' ')
      .concat(' ', '\n', '\u00a0', '\ufeff', '\u2028');
  const valid = (depth = 0): string => {
    const kind = random(depth > 3 ? 4 : 6);
    if (kind === 0) return String(random(1e9) / 1000);
    if (kind === 1) return `"s ${random(99)}\\n"`;
    if (kind === 2) return pick(['true', 'false', 'null']);
    if (kind === 3) return pick(['[]', '{ }']);
    if (kind === 4) return `[${list(random(4), () => valid(depth + 1), ' , ')}]`;
    return `{${list(random(4), () => `"k${random(5)}" :${valid(depth + 1)}`, ',\n')}}`;
  };
  const damaged = () => {
    const text = valid();
    const at = random(text.length + 1);
    return text.slice(0, at) + pick(PIECES) + text.slice(at + random(2));
  };
  const parse = (text: string) => {
    try {
      return { value: JSON.parse(text) as unknown };
    } catch {
      return undefined;
    }
  };
  const withoutLayout = (text: string) => text.replace(/("(?:[^"\\]|\\.)*")|\s/g, '$1');

  let accepted = 0;
  for (let i = 0; i < 20_000; i++) {
    const text = [valid, damaged, () => list(1 + random(7), () => pick(PIECES), '')][i % 3]();
    const expected = parse(text);
    for (const indent of [2, 0]) {
      const result = layoutJson(text, indent);
      const label = `${JSON.stringify(text)} with indent ${indent}`;
      expect('text' in result, label).toBe(expected !== undefined);
      if (!('text' in result)) continue;
      accepted++;
      expect(parse(result.text), label).toEqual(expected);
      expect(withoutLayout(result.text), label).toBe(withoutLayout(text));
      expect(layoutJson(result.text, indent), label).toEqual(result);
    }
  }
  expect(accepted).toBeGreaterThan(10_000);
});

it.each([
  [
    'a file of 3 MB',
    () => JSON.stringify(Array.from({ length: 60_000 }, (_, id) => ({ id, name: `n${id}\n`, tags: ['a', 'b'] }))),
    true,
  ],
  ['a long string', () => `"${'\\n'.repeat(3_000_000)}"`, true],
  ['a string without its end', () => `"${'\\n'.repeat(3_000_000)}`, false],
  ['many spaces', () => `${' '.repeat(3_000_000)}x`, false],
])('is fast on %s', (_, make, valid) => {
  const text = make();
  const start = performance.now();
  expect('text' in layoutJson(text, 2)).toBe(valid);
  expect(performance.now() - start).toBeLessThan(2000);
});

it('does not stop on very deep nesting', () => {
  const deep = '['.repeat(100_000) + ']'.repeat(100_000);
  expect(layoutJson(deep, 0)).toEqual({ text: deep });
});
