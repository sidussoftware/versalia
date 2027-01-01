import { createEditor } from '../../shared/editor';
import { onLanguageChange } from '../../shared/language';
import type { Lang } from '../../shared/languages';
import { pageTexts, type CommonTexts } from '../../shared/page-texts';
import { convert, type CaseId } from './logic';
import type { TextCaseTexts } from './texts';

type Counts = Pick<TextCaseTexts, 'chars' | 'words' | 'sentences' | 'lines'>;

const pageLang = () => document.documentElement.lang as Lang;
const cases = document.getElementById('cases')!;

const press = (pressed?: Element) => {
  for (const button of cases.children) button.ariaPressed = String(button === pressed);
};

const showCounts = (text: string) => {
  const lang = pageLang();
  const texts = pageTexts<Counts>();
  const count = (n: number, key: keyof Counts) =>
    `${n.toLocaleString(lang)} ${texts[key][new Intl.PluralRules(lang).select(n) === 'one' ? 0 : 1]}`;
  document.getElementById('stats')!.textContent = [
    count([...text].length, 'chars'),
    count((text.match(/\S+/g) || []).length, 'words'),
    count(text.split(/[.!?…](?=\s|$)|\n/).filter((s) => /[\p{L}\p{N}]/u.test(s)).length, 'sentences'),
    count(text ? text.split('\n').length : 0, 'lines'),
  ].join(', ');
};

const editor = createEditor({
  onChange(text) {
    press();
    showCounts(text);
  },
});

cases.onclick = (e) => {
  const button = (e.target as Element).closest('button');
  if (!button) return;
  editor.set(convert(button.dataset.case as CaseId, editor.text, pageLang()));
  press(button);
};

showCounts(editor.text);

// The text in the page is the sample, in the page's language.
const box = document.querySelector<HTMLTextAreaElement>('#text')!;
let sample = box.defaultValue;
onLanguageChange({
  done() {
    editor.message('');
    if (editor.text === sample) editor.replace(box.defaultValue);
    sample = box.defaultValue;
    showCounts(editor.text);
  },
  failed() {
    editor.message(pageTexts<CommonTexts>().languageFailed);
  },
});
