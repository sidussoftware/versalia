import CompareText from './compare-text/CompareText.astro';
import { COMPARE_TEXT } from './compare-text/texts';
import Json from './json/Json.astro';
import { JSON_TEXTS } from './json/texts';
import TextCase from './text-case/TextCase.astro';
import { TEXT_CASE } from './text-case/texts';
import { TOML_TEXTS } from './toml/texts';
import Toml from './toml/Toml.astro';
import { XML_TEXTS } from './xml/texts';
import Xml from './xml/Xml.astro';

/** A tool added here gets its pages, its menu entry and its place in the list. */
export const TOOLS = [
  { path: 'text-case', texts: TEXT_CASE, Screen: TextCase },
  { path: 'compare-text', texts: COMPARE_TEXT, Screen: CompareText },
  { path: 'json', texts: JSON_TEXTS, Screen: Json },
  { path: 'xml', texts: XML_TEXTS, Screen: Xml },
  { path: 'toml', texts: TOML_TEXTS, Screen: Toml },
];
