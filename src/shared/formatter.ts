import { createEditor } from './editor';

/** position: where the mistake is in the text. */
export type Formatted = { text: string; message: string } | { error: string; position?: number };

/** Puts the line and column of a position in the text into a message with {line} and {column}. */
export function withPlace(message: string, text: string, position: number): string {
  const lines = text.slice(0, position).split('\n');
  return message
    .replace('{line}', String(lines.length))
    .replace('{column}', String(lines[lines.length - 1].length + 1));
}

/** Runs the screen of Formatter.astro. layout gets the text and the indent: 2 for Format, 0 for Compact. */
export function createFormatter(layout: (text: string, indent: number) => Formatted) {
  const format = document.querySelector<HTMLButtonElement>('#format')!;
  const compact = document.querySelector<HTMLButtonElement>('#compact');

  const editor = createEditor({
    onChange(text) {
      format.disabled = !text.trim();
      if (compact) compact.disabled = format.disabled;
    },
  });

  const run = (indent: number) => {
    const result = layout(editor.text, indent);
    if ('text' in result) {
      editor.set(result.text);
      editor.message(result.message);
    } else {
      if (result.position !== undefined) editor.goTo(result.position);
      editor.message(result.error);
    }
  };
  format.onclick = () => run(2);
  if (compact) compact.onclick = () => run(0);
}
