import { diffArrays, diffWordsWithSpace } from 'diff';

export interface Part {
  text: string;
  changed: boolean;
}

export interface Row {
  kind: 'same' | 'removed' | 'added';
  /** Line numbers, from 1. */
  before?: number;
  after?: number;
  parts: Part[];
}

export interface Block {
  folded: boolean;
  rows: Row[];
}

/** Milliseconds for the whole comparison, because the page does not answer meanwhile. */
const LIMIT = 500;
/** Unchanged lines left around each change. */
const CONTEXT = 3;
const MIN_FOLDED = 4;

const whole = (text: string): Part[] => [{ text, changed: false }];

/** A line as it looks: spaces and the two ways of writing an accented letter do not show. */
const visible = (line: string) => line.replace(/\s/g, '').normalize();

/**
 * The parts of two lines. Nothing if the time is over, or if they have no word in common:
 * then only differences that cannot be seen are worth marking.
 */
const compareWords = (before: string, after: string, timeout: number) => {
  const changes = timeout > 0 && diffWordsWithSpace(before, after, { timeout });
  if (!changes) return;
  const share = changes.some((c) => !c.added && !c.removed && /[\p{L}\p{N}]/u.test(c.value));
  if (!share && visible(before) !== visible(after)) return;
  const side = (other: 'added' | 'removed'): Part[] =>
    changes.filter((c) => !c[other]).map((c) => ({ text: c.value, changed: c.added || c.removed }));
  return { before: side('added'), after: side('removed') };
};

/** Compares two texts line by line. Returns undefined if it does not finish within the limit. */
export function compare(before: string, after: string): Row[] | undefined {
  const end = performance.now() + LIMIT;
  const changes = diffArrays(before.split('\n'), after.split('\n'), { timeout: LIMIT });
  if (!changes) return;

  const rows: Row[] = [];
  let removed: Row[] = [];
  let added: Row[] = [];
  let beforeLine = 1;
  let afterLine = 1;

  const closeGroup = () => {
    for (let i = 0; i < Math.min(removed.length, added.length); i++) {
      const words = compareWords(removed[i].parts[0].text, added[i].parts[0].text, end - performance.now());
      if (!words) continue;
      removed[i].parts = words.before;
      added[i].parts = words.after;
    }
    // Not push(...lines): too many arguments for very long texts.
    for (const row of removed) rows.push(row);
    for (const row of added) rows.push(row);
    removed = [];
    added = [];
  };

  for (const change of changes) {
    if (!change.added && !change.removed) closeGroup();
    for (const line of change.value) {
      const parts = whole(line);
      if (change.removed) removed.push({ kind: 'removed', before: beforeLine++, parts });
      else if (change.added) added.push({ kind: 'added', after: afterLine++, parts });
      else rows.push({ kind: 'same', before: beforeLine++, after: afterLine++, parts });
    }
  }
  closeGroup();
  return rows;
}

/** Separates the unchanged lines far from any change, which the page hides at first. */
export function fold(rows: Row[]): Block[] {
  const blocks: Block[] = [];
  const add = (folded: boolean, from: number, to: number) => {
    if (from < to) blocks.push({ folded, rows: rows.slice(from, to) });
  };
  let shown = 0;
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].kind !== 'same') continue;
    let end = i;
    while (end < rows.length && rows[end].kind === 'same') end++;
    const from = i === 0 ? 0 : i + CONTEXT;
    const to = end === rows.length ? end : end - CONTEXT;
    if (to - from >= MIN_FOLDED) {
      add(false, shown, from);
      add(true, from, to);
      shown = to;
    }
    i = end;
  }
  add(false, shown, rows.length);
  return blocks;
}
