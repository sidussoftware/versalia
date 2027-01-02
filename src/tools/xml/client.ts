import { createFormatter } from '../../shared/formatter';
import { errorPlace, layoutXml } from './logic';

// Browsers report a mistake with an element in the document. The text can have one of its own, with another namespace.
const ERROR_NAMESPACES = [
  'http://www.w3.org/1999/xhtml',
  'http://www.mozilla.org/newlayout/xml/parsererror.xml', // Firefox
];

createFormatter((text, indent) => {
  // Some browsers refuse a byte order mark, which layoutXml drops.
  const xml = new DOMParser().parseFromString(text.replace(/^\ufeff/, ''), 'application/xml');
  const error = ERROR_NAMESPACES.map((name) => xml.getElementsByTagNameNS(name, 'parsererror')[0]).find(Boolean);
  if (!error) return { text: layoutXml(text, indent) };

  const place = errorPlace(error.textContent);
  if (!place) throw new Error(error.textContent);
  const lines = text.split('\n').slice(0, place.line);
  const lastLine = lines.at(-1)!;
  // The parser counts whole characters, the text box counts an emoji as two.
  return {
    error: lines.join('\n').length - lastLine.length + [...lastLine].slice(0, place.column - 1).join('').length,
  };
});
