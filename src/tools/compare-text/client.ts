import { pageTexts } from '../../shared/page-texts';
import { compare, fold, type Row } from './logic';
import type { CompareTextTexts } from './texts';

type Texts = CompareTextTexts['script'];

const before = document.querySelector<HTMLTextAreaElement>('#before')!;
const after = document.querySelector<HTMLTextAreaElement>('#after')!;
const result = document.getElementById('result')!;
// The message sums up the result, which can be very long: keep it above.
document.getElementById('msg')!.after(result);

const element = (tag: string, className: string, ...content: (Node | string)[]) => {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...content);
  return node;
};

const drawRow = (row: Row, texts: Texts) => {
  const sign = element('span', 'sign');
  if (row.kind !== 'same') {
    const visible = element('span', '', row.kind === 'added' ? '+' : '−');
    visible.ariaHidden = 'true';
    sign.append(visible, element('span', 'spoken', texts[row.kind]));
  }
  return element(
    'li',
    `row ${row.kind}`,
    element('span', 'number', String(row.before ?? '')),
    element('span', 'number', String(row.after ?? '')),
    sign,
    element('span', 'line', ...row.parts.map((p) => (p.changed ? element('mark', '', p.text) : p.text))),
  );
};

const drawRows = (rows: Row[], texts: Texts) => {
  const list = element('ul', '');
  for (const row of rows) list.append(drawRow(row, texts));
  return list;
};

const drawFold = (rows: Row[], texts: Texts, open: boolean) => {
  const count = rows.length.toLocaleString(document.documentElement.lang);
  const details = document.createElement('details');
  details.append(element('summary', '', texts.unfold.replace('{n}', count)));
  const fill = () => details.append(drawRows(rows, texts));
  details.open = open;
  // Drawn when first opened: a long text can have a hundred thousand of them.
  if (open) fill();
  else details.addEventListener('toggle', fill, { once: true });
  return details;
};

/** More rows than this would block the page while they are drawn. */
const MAX_ROWS = 10_000;
/** The texts of the result on the page. */
let drawn = ['', ''];
const isDrawn = () => drawn[0] === before.value && drawn[1] === after.value;

const update = () => {
  const texts = pageTexts<Texts>();
  const show = (message: string) => {
    document.getElementById('msg')!.textContent = message;
  };
  // With the same texts, as after a language change, what the visitor opened stays open.
  const open = isDrawn() ? [...result.querySelectorAll('details')].map((d) => d.open) : [];
  drawn = [before.value, after.value];
  result.replaceChildren();
  if (!before.value || !after.value) return show('');
  if (before.value === after.value) return show(texts.same);
  const rows = compare(before.value, after.value);
  const blocks = fold(rows ?? []);
  const visible = blocks.reduce((sum, block) => sum + (block.folded ? 0 : block.rows.length), 0);
  if (!rows || visible > MAX_ROWS) return show(texts.tooDifferent);

  // The columns of the line numbers are as wide as the longest one.
  result.style.setProperty('--digits', String(String(rows.length).length));
  let folds = 0;
  for (const block of blocks)
    result.append(block.folded ? drawFold(block.rows, texts, open[folds++]) : drawRows(block.rows, texts));
  const count = (kind: Row['kind']) =>
    rows.filter((r) => r.kind === kind).length.toLocaleString(document.documentElement.lang);
  show(texts.summary.replace('{added}', count('added')).replace('{removed}', count('removed')));
};

let timer = 0;
before.oninput = after.oninput = () => {
  clearTimeout(timer);
  timer = window.setTimeout(update, 300);
};
document.addEventListener('translated', update);
// A browser that goes back to this page restores the texts just before this event, without an input event.
window.addEventListener('pageshow', () => {
  if (!isDrawn()) update();
});
