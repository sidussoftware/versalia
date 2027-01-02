import { createFormatter } from '../../shared/formatter';
import { pageTexts } from '../../shared/page-texts';
import { layoutJson } from './logic';
import type { JsonTexts } from './texts';

createFormatter((text, indent) => {
  const texts = pageTexts<JsonTexts['script']>();
  const result = layoutJson(text, indent);
  if ('text' in result) return { text: result.text, message: texts.valid };
  const position = result.error;
  if (position === text.length) return { error: texts.incomplete, position };
  const lines = text.slice(0, position).split('\n');
  return {
    error: texts.invalid
      .replace('{line}', String(lines.length))
      .replace('{column}', String(lines[lines.length - 1].length + 1)),
    position,
  };
});
