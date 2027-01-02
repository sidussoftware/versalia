import { createEditor } from './editor';

/** position: where the mistake is in the text. */
export type Formatted = { text: string; message: string } | { error: string; position?: number };

/** Runs the screen of Formatter.astro. layout gets the text and the indent: 2 for Format, 0 for Compact. */
export function createFormatter(layout: (text: string, indent: number) => Formatted) {
  const format = document.querySelector<HTMLButtonElement>('#format')!;
  const compact = document.querySelector<HTMLButtonElement>('#compact')!;

  const editor = createEditor({
    onChange(text) {
      format.disabled = compact.disabled = !text.trim();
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
  compact.onclick = () => run(0);
}
