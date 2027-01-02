import { ParseError, parseTOML } from 'toml-eslint-parser';

/** error: where the first mistake is. tooLong: one string is too long for the library. */
export type Layout = { text: string } | { error: number } | { tooLong: true };

/**
 * Checks TOML and writes it again with new spacing: the tokens and the comments are copied, so the data cannot change.
 * Lines with content are never joined or split.
 */
export function layoutToml(text: string): Layout {
  // The library refuses a byte order mark.
  const source = text.replace(/^\ufeff/, '');
  let parsed;
  try {
    parsed = parseTOML(source);
  } catch (e) {
    if (e instanceof ParseError) return { error: e.index + text.length - source.length };
    // The stack is full: Firefox has its own error for it.
    if (e instanceof RangeError || (e as Error).name === 'InternalError') return { tooLong: true };
    throw e;
  }

  let output = '';
  let end = 0;
  let previous = '';
  let indent = 0;
  /** For each open bracket, the indent of its line. Brackets opened on the same line add one level, not one each. */
  const open: number[] = [];

  const parts = [...parsed.tokens, ...parsed.comments].sort((a, b) => a.range[0] - b.range[0]);
  for (const { range } of parts) {
    const gap = source.slice(end, range[0]);
    const part = source.slice(...range);
    const closes = part === ']' || part === '}';
    const bracket = closes ? open.pop() : open.at(-1);
    const breaks = gap.split('\n').length - 1;
    if (output && breaks) {
      indent = bracket === undefined ? 0 : closes ? bracket : bracket + 1;
      output += '\n'.repeat(Math.min(breaks, 2)) + '  '.repeat(indent);
    } else if (output) {
      output += part === '=' || previous === '=' ? ' ' : gap;
    }
    if (part === '[' || part === '{') open.push(indent);
    output += part;
    previous = part;
    end = range[1];
  }
  return { text: output + (source.includes('\n', end) ? '\n' : '') };
}
