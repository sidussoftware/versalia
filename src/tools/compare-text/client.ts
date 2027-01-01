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
    'div',
    `row ${row.kind}`,
    element('span', 'number', String(row.before ?? '')),
    element('span', 'number', String(row.after ?? '')),
    sign,
    element('span', 'line', ...row.parts.map((p) => (p.changed ? element('mark', '', p.text) : p.text))),
  );
};

const drawFold = (rows: Row[], texts: Texts) => {
  const summary = element(
    'summary',
    '',
    texts.unfold.replace('{n}', rows.length.toLocaleString(document.documentElement.lang)),
  );
  const details = element('details', '', summary);
  // Drawn when first opened: a long text can have a hundred thousand of them.
  details.addEventListener('toggle', () => drawRows(details, rows, texts), { once: true });
  return details;
};

const drawRows = (parent: Element, rows: Row[], texts: Texts) => {
  const fragment = document.createDocumentFragment();
  for (const row of rows) fragment.append(drawRow(row, texts));
  parent.append(fragment);
};

const update = () => {
  const texts = pageTexts<Texts>();
  const show = (message: string) => {
    document.getElementById('msg')!.textContent = message;
  };
  result.replaceChildren();
  if (!before.value || !after.value) return show('');
  if (before.value === after.value) return show(texts.same);
  const rows = compare(before.value, after.value);
  if (!rows) return show(texts.tooDifferent);

  // shortcut: every changed row is drawn, about 1 second for 40,000; draw in parts if people compare texts that big.
  for (const block of fold(rows)) {
    if (block.folded) result.append(drawFold(block.rows, texts));
    else drawRows(result, block.rows, texts);
  }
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
// At the start too: a browser that goes back to this page restores the texts just before this event.
window.addEventListener('pageshow', update);
