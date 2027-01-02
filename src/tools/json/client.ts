import { createEditor } from '../../shared/editor';
import { pageTexts } from '../../shared/page-texts';
import { layoutJson } from './logic';
import type { JsonTexts } from './texts';

const format = document.querySelector<HTMLButtonElement>('#format')!;
const compact = document.querySelector<HTMLButtonElement>('#compact')!;

const editor = createEditor({
  onChange(text) {
    format.disabled = compact.disabled = !text.trim();
  },
});

const layout = (indent: number) => {
  const texts = pageTexts<JsonTexts['script']>();
  const text = editor.text;
  const result = layoutJson(text, indent);
  if ('text' in result) {
    editor.set(result.text);
    editor.message(texts.valid);
    return;
  }
  const lines = text.slice(0, result.error).split('\n');
  editor.select(result.error);
  editor.message(
    result.error === text.length
      ? texts.incomplete
      : texts.invalid
          .replace('{line}', String(lines.length))
          .replace('{column}', String(lines[lines.length - 1].length + 1)),
  );
};

format.onclick = () => layout(2);
compact.onclick = () => layout(0);
