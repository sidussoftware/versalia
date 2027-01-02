import { createEditor } from './editor';
import { pageTexts, showMessage, type CommonTexts } from './page-texts';

/** The texts of a formatter's page. */
export interface FormatterTexts {
  name: string;
  title: string;
  description: string;
  input: string;
  placeholder: string;
  /** Read by the browser script. */
  script: {
    valid: string;
    /** Contains {line} and {column}. */
    invalid: string;
    /** For a mistake at the very end of the text. null: use the other message there too. */
    incomplete: string | null;
  };
}

/** error: where the first mistake is in the text. */
export type Layout = { text: string } | { error: number };

/** Runs the screen of Formatter.astro. layout gets the text and the indent: 2 for Format, 0 for Compact. */
export function createFormatter(layout: (text: string, indent: number) => Layout) {
  const format = document.querySelector<HTMLButtonElement>('#format')!;
  const compact = document.querySelector<HTMLButtonElement>('#compact');

  const editor = createEditor({
    onChange(text) {
      format.disabled = !text.trim();
      if (compact) compact.disabled = format.disabled;
    },
  });

  const run = (indent: number) => {
    const { text } = editor;
    const texts = pageTexts<CommonTexts & FormatterTexts['script']>();
    let result;
    try {
      result = layout(text, indent);
    } catch (e) {
      // For example, a string so long that the stack is full.
      console.error(e);
      showMessage(texts.formatFailed);
      return;
    }
    if ('text' in result) {
      editor.set(result.text);
      showMessage(texts.valid);
      return;
    }
    const lines = text.slice(0, result.error).split('\n');
    const invalid = texts.invalid
      .replace('{line}', String(lines.length))
      .replace('{column}', String(lines.at(-1)!.length + 1));
    editor.goTo(result.error);
    showMessage((result.error === text.length && texts.incomplete) || invalid);
  };
  format.onclick = () => run(2);
  if (compact) compact.onclick = () => run(0);
}
