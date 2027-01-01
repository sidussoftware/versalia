import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { compare, fold } from './logic';

const SIGNS = { same: ' ', removed: '-', added: '+' };

/** "-2||text": sign, line before, line after, text with the [changed] parts. */
const show = (before: string, after: string) =>
  compare(before, after)!.map(
    (r) =>
      `${SIGNS[r.kind]}${r.before ?? ''}|${r.after ?? ''}|` +
      r.parts.map((p) => (p.changed ? `[${p.text}]` : p.text)).join(''),
  );

const lines = (count: number) => Array.from({ length: count }, (_, i) => `line ${i}`);
const folds = (count: number, changedLine: number) => {
  const before = lines(count);
  return fold(compare(before.join('\n'), before.with(changedLine, 'x').join('\n'))!).map((b) => [
    b.folded,
    b.rows.length,
  ]);
};
const timed = <T>(run: () => T) => {
  const start = performance.now();
  const result = run();
  expect(performance.now() - start).toBeLessThan(2000);
  return result;
};
/** Always the same "random" numbers below the limit. */
const random = () => {
  let seed = 7;
  return (limit: number) => (seed = (seed * 16807) % 2147483647) % limit;
};

it('numbers the lines of both texts', () => {
  expect(show('a\nb\nc', 'a\nx\ny\nc')).toEqual([' 1|1|a', '-2||b', '+|2|x', '+|3|y', ' 3|4|c']);
});

it('puts removed lines before added ones', () => {
  expect(show('a\nb\nz', 'c\nd\nz')).toEqual(['-1||a', '-2||b', '+|1|c', '+|2|d', ' 3|3|z']);
});

it('highlights the changed words', () => {
  expect(show('port = 80 # web', 'port = 8080 # web')).toEqual(['-1||port = [80] # web', '+|1|port = [8080] # web']);
  expect(show("l'età è 3", "l'eta è 3")).toEqual(["-1||l'[età] è 3", "+|1|l'[eta] è 3"]);
});

it('does not highlight lines with nothing in common', () => {
  expect(show('foo bar', 'qux quux')).toEqual(['-1||foo bar', '+|1|qux quux']);
  expect(show('{ a }', '{ b }')).toEqual(['-1||{ a }', '+|1|{ b }']);
});

it('shows differences that cannot be seen', () => {
  expect(show('a b', 'a b ')).toEqual(['-1||a b', '+|1|a b[ ]']);
  expect(show('a\n', 'a')).toEqual([' 1|1|a', '-2||']);
  expect(show('}', '} ')).toEqual(['-1||}', '+|1|}[ ]']);
  expect(show('a\n', 'a\n  ')).toEqual([' 1|1|a', '-2||', '+|2|[  ]']);
  // The same letter, as one character and as a letter plus an accent.
  expect(show('caff\u00e8', 'caffe\u0300')).toEqual(['-1||[caff\u00e8]', '+|1|[caffe\u0300]']);
});

it('finds no change in equal texts', () => {
  expect(show('a\n\nb', 'a\n\nb')).toEqual([' 1|1|a', ' 2|2|', ' 3|3|b']);
});

it('compares long texts with few changes', () => {
  const before = lines(100_000);
  const rows = timed(() => compare(before.join('\n'), before.with(50_000, 'x').join('\n')))!;
  expect(rows.filter((r) => r.kind !== 'same')).toHaveLength(2);
});

it('gives up on long texts with nothing in order', () => {
  const next = random();
  const shuffled = lines(20_000);
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = next(i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  expect(timed(() => compare(lines(20_000).join('\n'), shuffled.join('\n')))).toBeUndefined();
});

it('leaves out the highlights when words take too long', () => {
  const next = random();
  const words = () => Array.from({ length: 20_000 }, () => `w${next(500)}`).join(' ');
  const rows = timed(() => compare(words(), words()))!;
  expect(rows.map((r) => [r.kind, r.parts.length])).toEqual([
    ['removed', 1],
    ['added', 1],
  ]);
});

it('folds long unchanged parts', () => {
  expect(folds(20, 10)).toEqual([
    [true, 7],
    [false, 8],
    [true, 6],
  ]);
});

it('folds only if at least four lines are hidden', () => {
  expect(folds(7, 6)).toEqual([[false, 8]]);
  expect(folds(8, 7)).toEqual([
    [true, 4],
    [false, 5],
  ]);
});

it('publishes the licence of the installed library', () => {
  expect(readFileSync('public/licenses/diff.txt', 'utf8')).toBe(readFileSync('node_modules/diff/LICENSE', 'utf8'));
});
