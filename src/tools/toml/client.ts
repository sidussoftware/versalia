import { createFormatter, withPlace } from '../../shared/formatter';
import { pageTexts } from '../../shared/page-texts';
import { layoutToml } from './logic';
import type { TomlTexts } from './texts';

createFormatter((text) => {
  const texts = pageTexts<TomlTexts['script']>();
  const result = layoutToml(text);
  if ('text' in result) return { text: result.text, message: texts.valid };
  if ('tooLong' in result) return { error: texts.tooLong };
  const position = result.error;
  const error = position === text.length ? texts.incomplete : withPlace(texts.invalid, text, position);
  return { error, position };
});
