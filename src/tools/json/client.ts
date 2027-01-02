import { createFormatter, withPlace } from '../../shared/formatter';
import { pageTexts } from '../../shared/page-texts';
import { layoutJson } from './logic';
import type { JsonTexts } from './texts';

createFormatter((text, indent) => {
  const texts = pageTexts<JsonTexts['script']>();
  const result = layoutJson(text, indent);
  if ('text' in result) return { text: result.text, message: texts.valid };
  const position = result.error;
  const error = position === text.length ? texts.incomplete : withPlace(texts.invalid, text, position);
  return { error, position };
});
