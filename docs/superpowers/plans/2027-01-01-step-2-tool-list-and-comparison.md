# Step 2: tool list, menu and text comparison

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/it/` becomes the list of tools, the case converter moves to `/it/text-case/`, and `/it/compare-text/` compares two texts.

**Architecture:** `src/tools/index.ts` lists the tools. One route creates a page for each tool and language, and wraps the tool's screen in the shared frame; the frame draws the menu from the same list. The comparison is a pure function that returns rows, and a browser script that draws them.

**Tech stack:** as in step 1, plus `diff` 10 (BSD-3-Clause, no dependencies, about 4 KB compressed).

**Spec:** `docs/superpowers/specs/2027-01-01-multi-tool-site-design.md`, step 2.

## Global constraints

- Same tool address in every language: `/<language>/text-case/`, `/<language>/compare-text/`. `/<language>/` always answers 200.
- Screens do not import `Page.astro`, or the list, the frame and the screens would import each other in a circle.
- Content-Security-Policy unchanged: no new inline script or style, and the three hashes stay as they are.
- No request to other domains, no text stored or sent. The privacy notice does not change.
- `SITE_HOST` is written by joining strings, never through `new URL`.
- All texts in `it`, `en`, `es`, `fr`, `de`. Every element that depends on the language has `data-t`.
- Colour is never the only signal. axe reports no violations, in light and dark.
- Commits follow Conventional Commits. No pull request and no merge without the owner's request.

## Measured before planning

In Node, on this machine: 100,000 lines with 100 changes take 46 ms, 5,000 shuffled lines 900 ms, 3,000 pairs of lines compared word by word 24 ms. One line of 130 KB against a different one takes over 10 s, and the library's `timeout` stops it on time. Drawing 10,000 rows takes about 0.3 s, 40,000 about 1.3 s.

So the comparison runs in the page with a limit of half a second, instead of the 3 seconds in the spec. A background worker would allow the longer limit, but it adds a second file that goes missing for tabs left open across an update.

## Review focus

Each line has its test in the task named.

1. Text pasted in both boxes, then a language change: both texts and the result stay, and the result's own words are translated (Task 3).
2. Leaving the page through the menu and coming back with the browser's back button: the texts and the result are there (Task 3).
3. Very long or very different texts: the page answers within the limit and says so (Tasks 2 and 3).
4. Differences that cannot be seen, such as a space at the end of a line or an empty last line: the line is marked as changed, with a visible background on the space (Tasks 2 and 3).
5. Pasted HTML: shown as text, never run (Task 3).

## Files

| File | Responsibility |
|---|---|
| `src/tools/index.ts` | `TOOLS`: address, texts and screen of each tool |
| `src/pages/[lang]/index.astro` | the tool list |
| `src/pages/[lang]/[tool].astro` | one route for all tools |
| `src/shared/Page.astro` | frame: site name, menu, language, theme, message line, privacy |
| `src/shared/language.ts` | runs on every page, also without a tool |
| `src/shared/style.css` | look shared by all pages |
| `src/tools/text-case/style.css` | look of the converter, moved out of the shared file |
| `src/tools/compare-text/` | `logic.ts`, `logic.test.ts`, `texts.ts`, `CompareText.astro`, `client.ts`, `style.css` |
| `public/licenses/diff.txt` | licence of the library sent to the browser |

---

### Task 1: tool list, menu and the converter's new address

**Files:**
- Create: `src/tools/index.ts`, `src/pages/[lang]/[tool].astro`, `src/tools/text-case/style.css`
- Modify: `src/pages/[lang]/index.astro`, `src/shared/{Page.astro,language.ts,texts.ts,style.css}`, `src/tools/text-case/{TextCase.astro,client.ts,texts.ts}`, `e2e/site.spec.ts`

**Interfaces, produced:**

```ts
// src/tools/index.ts
export const TOOLS = [{ path: 'text-case', texts: TEXT_CASE, Screen: TextCase }];
// each texts[lang] has: name, title, description: string; script: object (what the browser script reads with pageTexts())

// src/shared/language.ts: no export. Runs when loaded, writes failures in #msg,
// and after a change sends: document.dispatchEvent(new Event('translated'))

// src/shared/Page.astro props
{ lang: Lang; title: string; description: string; path: string /* '' or 'text-case/' */; scriptTexts?: object }
```

- `TextCaseTexts` gains `name`, and `chars, words, sentences, lines` move inside `script`. Screens take only `{ lang }`.
- `Page.astro` owns `<p id="msg" role="status">`, after the slot, so every page can show a message.

- [ ] **Step 1: change the browser tests first.** In `e2e/site.spec.ts` the converter tests open `/it/text-case/`, and the expected addresses follow. The page, accessibility and no-JavaScript tests cover every address in `['', 'text-case/']` for each language. Add:

```ts
test('the list links to each tool, and the menu marks the current one', async ({ page }) => {
  await page.goto('/it/');
  await expect(page).toHaveTitle('Versalia: Strumenti per il testo');
  await page.locator('#tools').getByRole('link', { name: 'Maiuscole e minuscole' }).click();
  await expect(page).toHaveURL('/it/text-case/');
  const menu = page.getByRole('navigation', { name: 'Strumenti' });
  await expect(menu.getByRole('link', { name: 'Maiuscole e minuscole' })).toHaveAttribute('aria-current', 'page');
  await page.getByRole('link', { name: 'Versalia' }).click();
  await expect(page).toHaveURL('/it/');
});

test('changing language on the list translates links and menu', async ({ page }) => {
  await page.goto('/it/');
  await page.locator('#lang').selectOption('de');
  await expect(page).toHaveURL('/de/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Textwerkzeuge');
  await page.getByRole('navigation').getByRole('link', { name: 'Groß- und Kleinschreibung' }).click();
  await expect(page).toHaveURL('/de/text-case/');
});

test('each page has its own addresses for search engines', async ({ request, baseURL }) => {
  const html = await (await request.get('/it/text-case/')).text();
  const host = `https://${new URL(baseURL!).hostname}`;
  expect(html).toContain(`<link rel="canonical" href="${host}/it/text-case/"`);
  expect(html).toContain(`hreflang="de" href="${host}/de/text-case/"`);
});
```

- [ ] **Step 2:** rebuild the image and run `npm run e2e`. Expected: the new tests and those on `/it/text-case/` FAIL with 404 or a missing element.

- [ ] **Step 3: implement.**
  - Route: `getStaticPaths` is every language with every tool; the page is `<Page {lang} {...texts} path={`${tool.path}/`} scriptTexts={texts.script}><tool.Screen {lang} /></Page>`.
  - Frame: the site name is a link to `/<language>/` and looks like today's title. The page title below it becomes the only `h1`, with today's look of the subtitle. The menu is `<nav aria-label>` under the header, with a link for each tool and `aria-current="page"` on the current one; links wrap on phones.
  - List page: `<ul id="tools">`; each item is a link with the tool's name, then its description.
  - The `#cases` rules, and the textarea's red border that continues their line, move to `src/tools/text-case/style.css`. The converter must look the same as before.
  - `client.ts` of the converter listens for `translated` instead of calling `onLanguageChange`.
  - Texts:

| | it | en | es | fr | de |
|---|---|---|---|---|---|
| menu (label) | Strumenti | Tools | Herramientas | Outils | Werkzeuge |
| list title | Strumenti per il testo | Text tools | Herramientas de texto | Outils de texte | Textwerkzeuge |
| list description | Strumenti gratuiti per lavorare con i testi. Funzionano nel tuo browser: niente di ciò che incolli viene inviato. | Free tools for working with text. They run in your browser: nothing you paste is sent. | Herramientas gratuitas para trabajar con textos. Funcionan en tu navegador: no se envía nada de lo que pegas. | Des outils gratuits pour travailler sur vos textes. Ils fonctionnent dans votre navigateur : rien de ce que vous collez n'est envoyé. | Kostenlose Werkzeuge für Texte. Sie laufen in deinem Browser: Nichts, was du einfügst, wird gesendet. |
| converter name | Maiuscole e minuscole | Text case | Mayúsculas y minúsculas | Majuscules et minuscules | Groß- und Kleinschreibung |

- [ ] **Step 4:** run `npm run lint`, `npm run typecheck`, `npm test`, rebuild the image, `npm run e2e`. Expected: all pass, and no policy error, because the inline scripts did not change.
- [ ] **Step 5:** commit `feat!: list the tools and give each one its address`.

---

### Task 2: comparison rules

**Files:** create `src/tools/compare-text/logic.ts`, `src/tools/compare-text/logic.test.ts`, `public/licenses/diff.txt`; modify `package.json`, `package-lock.json`.

**Interfaces, produced:**

```ts
export interface Part { text: string; changed: boolean }
export interface Row { kind: 'same' | 'removed' | 'added'; before?: number; after?: number; parts: Part[] }
export interface Block { folded: boolean; rows: Row[] }

/** undefined: not finished within the limit. */
export function compare(before: string, after: string): Row[] | undefined;
/** Hides unchanged lines far from any change. */
export function fold(rows: Row[]): Block[];
```

Rules:
- Lines are `text.split('\n')`, compared exactly with `diffArrays`. Line numbers start at 1; removed rows have only `before`, added rows only `after`.
- In each group of changes, removed rows come before added rows.
- Inside a group, the first removed line is paired with the first added one, and so on. A pair goes through `diffWordsWithSpace`, and its differing parts are `changed`. If the two lines share no letter or digit, or a line has no partner, nothing in them is highlighted: the whole line is new.
- One limit of 500 ms for everything. Lines not finished: return `undefined`. Words not finished: that pair, and the following ones, have no highlights.
- `fold` leaves 3 unchanged lines around each change and hides a run only if at least 4 lines would be hidden.

- [ ] **Step 1: write the tests.**

```ts
const show = (before: string, after: string) =>
  compare(before, after)!.map(
    (r) =>
      ({ same: ' ', removed: '-', added: '+' })[r.kind] +
      `${r.before ?? ''}|${r.after ?? ''}|` +
      r.parts.map((p) => (p.changed ? `[${p.text}]` : p.text)).join(''),
  );

it('numbers the lines of both texts', () => {
  expect(show('a\nb\nc', 'a\nx\ny\nc')).toEqual([' 1|1|a', '-2||b', '+|2|x', '+|3|y', ' 3|4|c']);
});
it('highlights the changed words', () => {
  expect(show('port = 80 # web', 'port = 8080 # web')).toEqual(['-1||port = [80] # web', '+|1|port = [8080] # web']);
  expect(show("l'età è 3", "l'eta è 3")).toEqual(["-1||l'[età] è 3", "+|1|l'[eta] è 3"]);
});
it('does not highlight lines with nothing in common', () => {
  expect(show('foo bar', 'qux quux')).toEqual(['-1||foo bar', '+|1|qux quux']);
});
it('shows differences that cannot be seen', () => {
  expect(show('a b', 'a b ')).toEqual(['-1||a b', '+|1|a b[ ]']);
  expect(show('a\n', 'a')).toEqual([' 1|1|a', '-2||']);
});
it('finds no change in equal texts', () => {
  expect(compare('a\nb', 'a\nb')!.every((r) => r.kind === 'same')).toBe(true);
});
it('stays within the limit', () => {
  // Three texts: 100,000 lines with one change; 20,000 shuffled lines; one line of 20,000 different words.
  // Expected: rows; undefined; two rows without highlights. Each in less than 2 seconds.
});
it('folds long unchanged parts', () => {
  const lines = Array.from({ length: 20 }, (_, i) => `line ${i}`);
  const changed = lines.with(10, 'x');
  const sizes = fold(compare(lines.join('\n'), changed.join('\n'))!).map((b) => [b.folded, b.rows.length]);
  expect(sizes).toEqual([[true, 7], [false, 8], [true, 6]]);
});
it('does not fold three lines or fewer', () => {
  // A change after 6 unchanged lines (3 would be hidden): one block, not folded.
});
it('publishes the licence of the installed library', () => {
  expect(readFileSync('public/licenses/diff.txt', 'utf8')).toBe(readFileSync('node_modules/diff/LICENSE', 'utf8'));
});
```

- [ ] **Step 2:** run `npm test`. Expected: FAIL, `logic` not found.
- [ ] **Step 3:** `npm install diff`, copy its licence file, implement `compare` and `fold`.
- [ ] **Step 4:** run `npm test`. Expected: all pass.
- [ ] **Step 5:** commit `feat: compare two texts line by line`.

---

### Task 3: comparison page

**Files:** create `src/tools/compare-text/{texts.ts,CompareText.astro,client.ts,style.css}`; modify `src/tools/index.ts`, `e2e/site.spec.ts`.

**Interfaces, consumed:** `compare`, `fold` (Task 2); `TOOLS`, `#msg`, the `translated` event (Task 1); `pageTexts()`.

Behaviour:
- Two boxes with visible labels, `#before` and `#after`, side by side from 900 px and stacked below. Empty at the start. The script never writes in them, so the browser's own undo works and no Undo button is needed.
- The result, `#result`, updates 300 ms after the last change, at page load (the browser may have restored the texts) and after `translated`.
- A box is empty: no result and no message, or the first text pasted would appear as all removed. Same texts: a message only. Limit exceeded: a message only. Otherwise `#msg` tells how many lines were added and removed, which screen readers announce.
- Each row: two line numbers, the sign `+` or `−`, the text. The sign is hidden from screen readers, which get the word instead. Changed words are in `<mark>`.
- Folded parts are `<details>`; their rows are created when opened. Opening one stays the visitor's choice until the texts change.
- Rows are built with `textContent` only. Long lines wrap. Boxes and result use the system's fixed-width font.
- `// shortcut: every changed row is drawn, about 1 second for 40,000 rows; draw in parts if people compare files that big.`

- [ ] **Step 1: write the browser tests.** Add `compare-text/` to the addresses checked on every language and theme, and test axe also with a result on screen. Then:

```ts
test.describe('comparison', () => {
  const fill = async (page: Page, before: string, after: string) => {
    await page.locator('#before').fill(before);
    await page.locator('#after').fill(after);
  };

  test('shows added and removed lines with the changed words', async ({ page }) => {
    await page.goto('/it/compare-text/');
    await page.getByLabel('Prima').fill('uno\nporta 80');
    await expect(page.locator('#result')).toBeEmpty();
    await page.getByLabel('Dopo').fill('uno\nporta 8080\ntre');
    await expect(page.getByRole('status')).toHaveText('Righe aggiunte: 2. Righe tolte: 1.');
    await expect(page.locator('#result .removed')).toContainText('porta 80');
    await expect(page.locator('#result .added')).toHaveCount(2);
    await expect(page.locator('#result mark')).toHaveText(['80', '8080']);
  });
  test('says when the texts are the same', ...);          // 'I testi sono uguali.', #result empty
  test('says when the texts are too different', ...);     // 20,000 shuffled lines: the message, #result empty
  test('folds unchanged lines and opens them', ...);      // 20 lines, change in the 11th: 'Mostra 7 righe uguali' opens to 7 rows
  test('shows pasted HTML as text', ...);                 // '<img src=x onerror=alert(1)>': no img in #result, no dialog
  test('keeps texts and result when changing language', ...); // to 'en': both values stay, status 'Lines added: 1. Lines removed: 1.'
  test('keeps texts and result after going back', ...);   // menu link to the converter, page.goBack()
  test('works on a phone', ...);                          // 390 px: page.evaluate(() => document.documentElement.scrollWidth) <= 390 with a 500-letter word
});
```

- [ ] **Step 2:** rebuild the image, run `npm run e2e`. Expected: the comparison tests FAIL, page not found.
- [ ] **Step 3: implement**, with these texts:

| | it | en | es | fr | de |
|---|---|---|---|---|---|
| name | Confronta testi | Compare texts | Comparar textos | Comparer des textes | Texte vergleichen |
| title | Confronta due testi | Compare two texts | Comparar dos textos | Comparer deux textes | Zwei Texte vergleichen |
| description | Trova le differenze tra due testi, riga per riga e parola per parola. Gratis, e i testi restano nel tuo browser. | Find the differences between two texts, line by line and word by word. Free, and your texts stay in your browser. | Encuentra las diferencias entre dos textos, línea por línea y palabra por palabra. Gratis, y los textos no salen de tu navegador. | Trouvez les différences entre deux textes, ligne par ligne et mot par mot. Gratuit, et vos textes restent dans votre navigateur. | Finde die Unterschiede zwischen zwei Texten, Zeile für Zeile und Wort für Wort. Kostenlos, und deine Texte bleiben im Browser. |
| before | Prima | Before | Antes | Avant | Vorher |
| after | Dopo | After | Después | Après | Nachher |
| placeholder | Incolla qui il testo | Paste the text here | Pega aquí el texto | Collez le texte ici | Text hier einfügen |
| same | I testi sono uguali. | The texts are the same. | Los textos son iguales. | Les textes sont identiques. | Die Texte sind gleich. |
| tooDifferent | I testi sono troppo diversi per confrontarli. | The texts are too different to compare. | Los textos son demasiado diferentes para compararlos. | Les textes sont trop différents pour être comparés. | Die Texte sind zu unterschiedlich für einen Vergleich. |
| summary | Righe aggiunte: {added}. Righe tolte: {removed}. | Lines added: {added}. Lines removed: {removed}. | Líneas añadidas: {added}. Líneas eliminadas: {removed}. | Lignes ajoutées : {added}. Lignes supprimées : {removed}. | Zeilen hinzugefügt: {added}. Zeilen entfernt: {removed}. |
| unfold | Mostra {n} righe uguali | Show {n} unchanged lines | Mostrar {n} líneas iguales | Afficher {n} lignes identiques | {n} gleiche Zeilen anzeigen |
| added (row) | aggiunta | added | añadida | ajoutée | hinzugefügt |
| removed (row) | tolta | removed | eliminada | supprimée | entfernt |

- [ ] **Step 4:** run every check and `npm run e2e`. Expected: all pass.
- [ ] **Step 5:** commit `feat: add the text comparison`.

---

### Task 4: documents and final check

**Files:** modify `README.md`, `CLAUDE.md`, the spec.

- [ ] **Step 1: documents.** README: the two tools, the addresses, how to add a tool, the library and its licence. CLAUDE.md: the list of tools, screens without `Page.astro`, the `translated` event, `#msg` in the frame, licences in `public/licenses/`. `DEPLOY.md` needs no change: the address to check is still `/it/`.
- [ ] **Step 2: look.** Screenshots of the list, the converter and the comparison at 1280 and 390 px, light and dark. The converter matches step 1, apart from the menu. Show them to the owner.
- [ ] **Step 3: from a clean clone,** `npm ci`, all checks, image, browser tests. Expected: all pass.
- [ ] **Step 4:** commit `docs: describe the tool list and the comparison`, push the branch. Then one review of the whole branch by a fresh reviewer, one pass of fixes, and ask the owner about the pull request.

## Not in this plan

Swapping the two texts, a copyable or downloadable result, ignoring spaces or case, and a redirect from the converter's old address: `/it/` stays valid and shows the list, one click away.
