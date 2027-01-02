import { expect, it } from 'vitest';
import { errorPlace, layoutXml } from './logic';

const COMPACT = '<?xml version="1.0"?><!-- c --><r a="1"><i><n>x</n><e/><t> </t></i><p>hi <b>a</b> <i>b</i></p></r>';
const FORMATTED = `<?xml version="1.0"?>
<!-- c -->
<r a="1">
  <i>
    <n>x</n>
    <e/>
    <t> </t>
  </i>
  <p>hi <b>a</b> <i>b</i></p>
</r>`;
const DOCTYPE = `<!DOCTYPE r SYSTEM "x]>[.dtd" [ <!-- ]> ' --> <?p ]> " ?>\n<!ENTITY e ']>"'> ] >`;
const COPIED = [
  '<p>a <b> <i>x</i> </b></p>',
  '<p xml:space="preserve"> <b/> </p>',
  "<p xml:space = 'preserve'> <b/> </p>",
  '<p> <![CDATA[ <b> ]]> </p>',
  '<p><![CDATA[]]> <b/></p>',
  '<p>\u00a0<b/> </p>',
  '<p>&#32;<b/> </p>',
  '<p>\n</p>',
  `<p a="/>" b='">'\n  c="1"/>`,
  `<!-- <b>\n  "' -->`,
  '<?p a="1>" <b> ?>',
  '<p></p >',
  '<p> <!-- c --> </p>',
  '<p><?p?></p>',
];

it('formats', () => {
  expect(layoutXml(COMPACT, 2)).toBe(FORMATTED);
});

it('compacts', () => {
  expect(layoutXml(FORMATTED, 0)).toBe(COMPACT);
});

it.each(COPIED)('copies %j as it is', (part) => {
  const text = `<r>\n <q> ${part} <s/></q><q/>\n</r>`;
  expect(layoutXml(text, 2)).toBe(`<r>\n  <q>\n    ${part}\n    <s/>\n  </q>\n  <q/>\n</r>`);
  expect(layoutXml(text, 0)).toBe(`<r><q>${part}<s/></q><q/></r>`);
});

it('copies a DOCTYPE as it is', () => {
  expect(layoutXml(`${DOCTYPE} <r> <a/></r>`, 2)).toBe(`${DOCTYPE}\n<r>\n  <a/>\n</r>`);
});

it('drops a byte order mark and spaces around the root', () => {
  expect(layoutXml('\ufeff \n<r/>\n', 2)).toBe('<r/>');
});

it('gives the same result when repeated', () => {
  for (const text of [COMPACT, `${DOCTYPE}<r> ${COPIED.join(' ')}</r>`]) {
    const formatted = layoutXml(text, 2);
    const compact = layoutXml(text, 0);
    expect(layoutXml(formatted, 2)).toBe(formatted);
    expect(layoutXml(compact, 0)).toBe(compact);
    expect(layoutXml(formatted, 0)).toBe(compact);
    expect(layoutXml(compact, 2)).toBe(formatted);
  }
});

const repeat = (count: number, make: (i: number) => string) =>
  Array.from({ length: count }, (_, i) => make(i)).join('');
it.each([
  ['a file of 3 MB', () => `<r>${repeat(60_000, (i) => `<item id="${i}"><name>n${i}</name><v>1.50</v></item>\n`)}</r>`],
  ['a long CDATA', () => `<r><![CDATA[${']>'.repeat(3_000_000)}]]></r>`],
  ['a long attribute', () => `<r a="${'x>'.repeat(3_000_000)}"/>`],
  ['a long text', () => `<r>${'x y\n'.repeat(3_000_000)}</r>`],
  ['a long DOCTYPE', () => `<!DOCTYPE r [${repeat(200_000, (i) => `<!ENTITY a${i} "1"> `)}]><r/>`],
  ['many tags in a text', () => `<r>x${'<a>b</a>'.repeat(300_000)}</r>`],
  ['deep nesting', () => `${'<a>'.repeat(4900)}<b/>${'</a>'.repeat(4900)}`],
])('is fast on %s', (_, make) => {
  const text = make();
  const start = performance.now();
  layoutXml(text, 2);
  expect(layoutXml(text, 0).length).toBeGreaterThan(text.length * 0.9);
  expect(performance.now() - start).toBeLessThan(2000);
});

it.each([
  ['error on line 2 at column 11: Opening and ending tag mismatch: b line 1 and a', { line: 2, column: 11 }],
  [
    'XML Parsing Error: mismatched tag. Expected: </h1>.\nLocation: http://localhost:4321/en/xml/\nLine Number 12, Column 5:<a></b>',
    { line: 12, column: 5 },
  ],
  [
    'Errore interpretazione XML: tag non corrispondente.\nIndirizzo: https://example.org/\nLinea numero 1, colonna 8:',
    { line: 1, column: 8 },
  ],
  [
    'Erreur d’analyse XML : balise non correspondante.\nEmplacement : https://example.org/\nNuméro de ligne 2, Colonne 11\u00a0:',
    { line: 2, column: 11 },
  ],
  [
    'warning on line 1 at column 26: xmlns: URI x is not absolute\nerror on line 4 at column 11: Opening and ending tag mismatch',
    { line: 4, column: 11 },
  ],
  ['something else', undefined],
])('reads the place in %j', (message, place) => {
  expect(errorPlace(message)).toEqual(place);
});
