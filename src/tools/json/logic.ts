export type Layout = { text: string } | { error: number };

// Spaces, then one token: a mark, a string, another value, or the end of the text.
// The string does not backtrack: plain characters, then an escape and plain characters, repeated.
const TOKEN =
  /[ \t\n\r]*(?:([{}[\],:])|("[^"\\\u0000-\u001f]*(?:\\(?:["\\/bfnrt]|u[\da-fA-F]{4})[^"\\\u0000-\u001f]*)*")|((?:-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null)(?![\w.+-]))|$)/y;
const SPACES = /[ \t\n\r]*/y;

/**
 * Writes the JSON again with new spacing: the tokens are copied, so the data cannot change.
 * indent 0 puts everything on one line. error is the position of the first mistake.
 */
export function layoutJson(text: string, indent: number): Layout {
  const output: string[] = [];
  /** The closing brackets still to come. */
  const open: string[] = [];
  let expected: 'value' | 'key' | 'colon' | 'next' | 'end' = 'value';
  /** Just after an opening bracket. */
  let empty = false;

  const newLine = () => {
    if (indent) output.push('\n' + ' '.repeat(indent * open.length));
  };
  const write = (token: string) => {
    if (empty) newLine();
    empty = false;
    output.push(token);
  };

  TOKEN.lastIndex = 0;
  for (;;) {
    const start = TOKEN.lastIndex;
    const match = TOKEN.exec(text);
    if (!match) {
      SPACES.lastIndex = start;
      SPACES.test(text);
      return { error: SPACES.lastIndex };
    }
    const [, mark, string, other] = match;
    const token = mark ?? string ?? other;
    if (token === undefined) return expected === 'end' ? { text: output.join('') } : { error: text.length };

    if (token === open.at(-1) && (expected === 'next' || empty)) {
      open.pop();
      if (!empty) newLine();
      empty = false;
      output.push(token);
      expected = open.length ? 'next' : 'end';
    } else if (expected === 'next' && token === ',') {
      output.push(token);
      newLine();
      expected = open.at(-1) === '}' ? 'key' : 'value';
    } else if (expected === 'colon' && token === ':') {
      output.push(indent ? ': ' : ':');
      expected = 'value';
    } else if (expected === 'key' && string) {
      write(token);
      expected = 'colon';
    } else if (expected === 'value' && (token === '{' || token === '[')) {
      write(token);
      open.push(token === '{' ? '}' : ']');
      empty = true;
      expected = token === '{' ? 'key' : 'value';
    } else if (expected === 'value' && !mark) {
      write(token);
      expected = open.length ? 'next' : 'end';
    } else {
      return { error: TOKEN.lastIndex - token.length };
    }
  }
}
