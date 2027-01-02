// Comment, CDATA, processing instruction, DOCTYPE with its internal part, tag, text.
// Inside a repetition, the choices never start with the same character: it does not backtrack.
const TOKEN =
  /<!--[^]*?-->|<!\[CDATA\[[^]*?\]\]>|<\?[^]*?\?>|<!DOCTYPE(?:"[^"]*"|'[^']*'|[^"'[>]+)*(?:\[(?:<!--[^]*?-->|<\?[^]*?\?>|"[^"]*"|'[^']*'|<(?![!?])|<!(?!--)|[^\]"'<]+)*\][ \t\r\n]*)?>|<(?:"[^"]*"|'[^']*'|[^"'>]+)+>|[^<]+/g;
const PRESERVE = /[ \t\r\n]xml:space[ \t\r\n]*=[ \t\r\n]*["']preserve["']/;

/** single: something that stands alone on a line, such as a comment or an empty element. */
const kindOf = (token: string) => {
  if (token[0] !== '<') return /[^ \t\r\n]/.test(token) ? 'text' : 'space';
  if (token.startsWith('<![')) return 'text';
  if (token[1] === '/') return 'close';
  return token[1] === '!' || token[1] === '?' || token.endsWith('/>') ? 'single' : 'open';
};

/**
 * Writes well-formed XML again with new spacing between tags; indent 0 puts everything on one line.
 * Elements with text, without tags inside or with xml:space="preserve" are copied whole: there, spaces can matter.
 */
export function layoutXml(text: string, indent: number): string {
  const tokens = text.match(TOKEN) ?? [];
  const kinds = tokens.map(kindOf);

  /** For each element to copy whole, the position of its closing tag. */
  const copied = new Map<number, number>();
  const open: { start: number; copy: boolean; hasTags: boolean }[] = [];
  kinds.forEach((kind, i) => {
    const parent = open.at(-1);
    if (kind === 'close') {
      const { start, copy, hasTags } = open.pop()!;
      if (copy || !hasTags) copied.set(start, i);
    } else if (parent && kind === 'text') {
      parent.copy = true;
    } else if (parent && kind !== 'space' && !/^<[!?]/.test(tokens[i])) {
      parent.hasTags = true;
    }
    if (kind === 'open') open.push({ start: i, copy: PRESERVE.test(tokens[i]), hasTags: false });
  });

  const lines: string[] = [];
  let depth = 0;
  for (let i = 0; i < tokens.length; i++) {
    const kind = kinds[i];
    // Text in an element is copied with it: what is left is a byte order mark before the root.
    if (kind === 'space' || kind === 'text') continue;
    if (kind === 'close') depth--;
    const end = copied.get(i) ?? i;
    lines.push(' '.repeat(indent * depth) + tokens.slice(i, end + 1).join(''));
    if (kind === 'open' && end === i) depth++;
    i = end;
  }
  return lines.join(indent ? '\n' : '');
}

/**
 * Line and column, from 1, in the message of a browser's XML parser.
 * Chromium can put warnings before the error. Firefox writes in the language of the browser:
 * there, look for a line with two numbers and a colon.
 */
export function errorPlace(message: string): { line: number; column: number } | undefined {
  const match = /error on line (\d+) at column (\d+)|\n\D*(\d+)\D+(\d+)\s*:/.exec(message);
  return match ? { line: Number(match[1] ?? match[3]), column: Number(match[2] ?? match[4]) } : undefined;
}
