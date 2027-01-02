import AxeBuilder from '@axe-core/playwright';
import { test as base, expect, type Page } from '@playwright/test';
import { LANGS } from '../src/shared/languages';

// Every test also fails on page errors, blocked code and requests to other hosts.
const test = base.extend<{ allowedErrors: RegExp[]; problems: void }>({
  allowedErrors: [[], { option: true }],
  problems: [
    async ({ page, baseURL, allowedErrors }, use) => {
      const problems: string[] = [];
      page.on('pageerror', (e) => problems.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error') problems.push(m.text());
      });
      page.on('request', (r) => {
        if (new URL(r.url()).host !== new URL(baseURL!).host) problems.push(`Request to ${r.url()}`);
      });
      await use();
      expect(problems.filter((p) => !allowedErrors.some((a) => a.test(p)))).toEqual([]);
    },
    { auto: true },
  ],
});

const PATHS = ['', 'text-case/', 'compare-text/', 'json/'];

const text = (page: Page) => page.locator('#text');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test.describe('pages', () => {
  for (const colorScheme of ['light', 'dark'] as const) {
    for (const url of LANGS.flatMap((lang) => PATHS.map((path) => `/${lang}/${path}`))) {
      test(`${url} opens without errors and is accessible (${colorScheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme });
        await page.goto(url);
        await expect(page.locator('html')).toHaveAttribute('lang', url.slice(1, 3));
        await page.locator('summary').click();
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      });
    }
  }

  test('sends the security headers everywhere', async ({ request }) => {
    for (const path of ['/it/', '/it/nope', '/fonts/figtree-latin-wght-normal.woff2']) {
      const headers = (await request.get(path)).headers();
      expect(headers['strict-transport-security']).toBe('max-age=31536000');
      expect(headers['x-content-type-options']).toBe('nosniff');
      expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
      expect(headers['x-frame-options']).toBe('DENY');
      expect(headers['content-security-policy']).toContain("default-src 'self'");
      expect(headers['content-security-policy']).not.toContain('unsafe');
    }
  });

  test('answers the right way for each kind of address', async ({ request }) => {
    expect((await request.get('/it/nope')).status()).toBe(404);
    const redirect = await request.get('/it', { maxRedirects: 0 });
    expect([redirect.status(), redirect.headers().location]).toEqual([301, '/it/']);
    expect((await request.get('/it/')).headers()['cache-control']).toBe('no-cache');
    const font = await request.get('/fonts/figtree-latin-wght-normal.woff2');
    expect(font.headers()['cache-control']).toBe('max-age=2592000');
  });

  test('gives each page its own addresses for search engines', async ({ request, baseURL }) => {
    const host = `https://${new URL(baseURL!).hostname}`;
    for (const path of PATHS) {
      const html = await (await request.get(`/it/${path}`)).text();
      expect(html).not.toContain('SITE_HOST');
      expect(html).toContain(`<link rel="canonical" href="${host}/it/${path}"`);
      expect(html).toContain(`hreflang="de" href="${host}/de/${path}"`);
    }
  });
});

test.describe('home page', () => {
  test.use({ locale: 'de-CH' });

  test('goes to the browser language, then to the saved one', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL('/de/');
    await page.evaluate(() => localStorage.setItem('lang', 'fr'));
    await page.goto('/');
    await expect(page).toHaveURL('/fr/');
  });
});

test.describe('home page in an unknown language', () => {
  test.use({ locale: 'ja-JP' });

  test('goes to English', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL('/en/');
  });
});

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

test('remembers the theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/it/text-case/');
  const theme = page.getByRole('switch', { name: 'Tema scuro' });
  await expect(theme).not.toBeChecked();
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  await theme.click();
  await page.reload();
  await expect(theme).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('converts, undoes, redoes, clears and copies', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/it/text-case/');
  await expect(button(page, 'Annulla')).toBeDisabled();
  await text(page).fill('ciao mondo');
  await button(page, 'MAIUSCOLO').click();
  await expect(text(page)).toHaveValue('CIAO MONDO');
  await expect(button(page, 'MAIUSCOLO')).toHaveAttribute('aria-pressed', 'true');

  await button(page, 'Annulla').click();
  await expect(text(page)).toHaveValue('ciao mondo');
  await expect(button(page, 'MAIUSCOLO')).toHaveAttribute('aria-pressed', 'false');
  await button(page, 'Ripeti').click();
  await expect(text(page)).toHaveValue('CIAO MONDO');

  await button(page, 'Copia').click();
  await expect(page.getByRole('status')).toHaveText('Testo copiato.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('CIAO MONDO');

  await button(page, 'Cancella').click();
  await expect(text(page)).toHaveValue('');
  await expect(text(page)).toBeFocused();
  await expect(page.getByRole('status')).toHaveText('');
});

// Firefox restores the state of the buttons when the page is reloaded.
test('starts with nothing to undo or redo', async ({ page }) => {
  await page.route('**/it/text-case/', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replaceAll(' disabled', '') });
  });
  await page.goto('/it/text-case/');
  await expect(button(page, 'Annulla')).toBeDisabled();
  await expect(button(page, 'Ripeti')).toBeDisabled();
});

test('goes on with the same text after going back to the page', async ({ page }) => {
  await page.goto('/it/text-case/');
  await text(page).fill('ciao mondo');
  await page.getByRole('link', { name: 'Versalia' }).click();
  await expect(page).toHaveURL('/it/');
  await page.goBack();
  await expect(text(page)).toHaveValue('ciao mondo');
  await expect(page.locator('#stats')).toContainText('2 parole');
  await button(page, 'MAIUSCOLO').click();
  await expect(text(page)).toHaveValue('CIAO MONDO');
});

test('undoes and redoes with the keyboard', async ({ page }) => {
  await page.goto('/it/text-case/');
  await text(page).fill('ciao');
  await button(page, 'MAIUSCOLO').click();
  await page.keyboard.press('Control+z');
  await expect(text(page)).toHaveValue('ciao');
  await page.keyboard.press('Control+y');
  await expect(text(page)).toHaveValue('CIAO');
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+Shift+Z');
  await expect(text(page)).toHaveValue('CIAO');
});

test('leaves Ctrl+Z to the browser while typing', async ({ page }) => {
  await page.goto('/it/text-case/');
  await text(page).fill('');
  await button(page, 'Cancella').click();
  await text(page).pressSequentially('ab');
  await page.keyboard.press('Control+z');
  // Our own undo would remove both letters at once.
  await expect(text(page)).toHaveValue('a');
});

test('says when the text cannot be copied, and selects it', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error('blocked'));
  });
  await page.goto('/it/text-case/');
  await text(page).fill('ciao');
  await button(page, 'Copia').click();
  await expect(page.getByRole('status')).toContainText('Copia non riuscita');
  expect(await text(page).evaluate((t: HTMLTextAreaElement) => t.selectionEnd)).toBe(4);
});

test('counts characters, words, sentences and lines', async ({ page }) => {
  await page.goto('/it/text-case/');
  await text(page).fill('Ciao. Come va?\nBene');
  await expect(page.locator('#stats')).toHaveText('19 caratteri, 4 parole, 3 frasi, 2 righe');
  await text(page).fill('👍');
  await expect(page.locator('#stats')).toHaveText('1 carattere, 1 parola, 0 frasi, 1 riga');
});

test.describe('changing language', () => {
  const language = (page: Page) => page.locator('#lang');

  test('keeps text and undo, without loading a new page', async ({ page }) => {
    await page.goto('/it/text-case/');
    await page.evaluate(() => Object.assign(window, { samePage: true }));
    await text(page).fill('ciao mondo');
    await button(page, 'MAIUSCOLO').click();
    await language(page).selectOption('fr');

    await expect(page).toHaveURL('/fr/text-case/');
    await expect(page).toHaveTitle('Versalia: Changer majuscules et minuscules');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /Convertissez/);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/fr\/text-case\/$/);
    await expect(text(page)).toHaveAttribute('placeholder', 'Saisissez ou collez votre texte ici');
    await expect(page.locator('#stats')).toHaveText('10 caractères, 2 mots, 1 phrase, 1 ligne');
    await expect(text(page)).toHaveValue('CIAO MONDO');
    await button(page, 'Annuler').click();
    await expect(text(page)).toHaveValue('ciao mondo');
    await button(page, 'Copier').click();
    await expect(page.getByRole('status')).not.toHaveText('');
    await expect(page.getByRole('status')).not.toContainText('Copia');
    expect(await page.evaluate(() => 'samePage' in window)).toBe(true);

    await page.goto('/');
    await expect(page).toHaveURL('/fr/');
  });

  test('translates the sample only if it is untouched', async ({ page }) => {
    await page.goto('/it/text-case/');
    await language(page).selectOption('en');
    await expect(text(page)).toHaveValue(/^this is a sample text/);
    await expect(button(page, 'Undo')).toBeDisabled();
    await text(page).fill('mine');
    await language(page).selectOption('de');
    await expect(page).toHaveURL('/de/text-case/');
    await expect(text(page)).toHaveValue('mine');
    await button(page, 'Rückgängig').click();
    await expect(text(page)).toHaveValue(/^this is a sample text/);
  });

  test('ends with the last of two quick changes', async ({ page }) => {
    await page.goto('/it/text-case/');
    let answerEnglish = () => {};
    await page.route('**/en/text-case/', async (route) => {
      await new Promise<void>((resolve) => (answerEnglish = resolve));
      await route.continue();
    });
    const late = page.waitForRequest('**/en/text-case/');
    await language(page).selectOption('en');
    await late;
    await language(page).selectOption('fr');
    await expect(page).toHaveURL('/fr/text-case/');
    const answered = page.waitForResponse('**/en/text-case/');
    answerEnglish();
    await (await answered).finished();
    await expect(language(page)).toHaveValue('fr');
    await expect(page).toHaveURL('/fr/text-case/');
    await expect(button(page, 'Annuler')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('lang'))).toBe('fr');
  });

  // The buttons or texts may have changed with the scripts: a tab left open must not mix two versions.
  test('changes nothing when the page comes from a newer version of the site', async ({ page }) => {
    await page.goto('/it/text-case/');
    await page.route('**/en/text-case/', async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(/\/_astro\/TextCase[^"]+\.js/, '/_astro/TextCase.newer.js');
      await route.fulfill({ response, body });
    });
    await page.locator('#lang').selectOption('en');
    await expect(page.getByRole('status')).toContainText('Cambio lingua non riuscito');
    await expect(page).toHaveURL('/it/text-case/');
    await expect(button(page, 'MAIUSCOLO')).toBeVisible();
  });

  for (const [name, answer] of [
    ['cannot be fetched', undefined],
    ['answers with an error', { status: 500, body: 'error' }],
    ['has a different structure', { body: '<html lang="en"><title data-t>Newer page</title></html>' }],
  ] as const) {
    test.describe(`when the page ${name}`, () => {
      test.use({ allowedErrors: [/Failed to load resource/] });

      test('changes nothing and says so', async ({ page }) => {
        await page.goto('/it/text-case/');
        await page.route('**/en/text-case/', (route) => (answer ? route.fulfill(answer) : route.abort()));
        await text(page).fill('ciao');
        await language(page).selectOption('en');
        await expect(page.getByRole('status')).toHaveText(
          'Cambio lingua non riuscito: controlla la connessione. Se non basta, copia il testo e ricarica la pagina.',
        );
        await expect(text(page)).toHaveValue('ciao');
        await expect(language(page)).toHaveValue('it');
        await expect(page).toHaveURL('/it/text-case/');
        await expect(page).toHaveTitle('Versalia: Cambia maiuscole e minuscole');
        expect(await page.evaluate(() => localStorage.length)).toBe(0);
      });
    });
  }
});

test.describe('comparison', () => {
  const result = (page: Page) => page.locator('#result');
  const status = (page: Page) => page.getByRole('status');
  const fill = async (page: Page, before: string, after: string) => {
    await page.locator('#before').fill(before);
    await page.locator('#after').fill(after);
  };
  const lines = (count: number) => Array.from({ length: count }, (_, i) => `line ${i}`);

  test('shows added and removed lines with the changed words', async ({ page }) => {
    await page.goto('/it/compare-text/');
    await page.getByLabel('Prima').fill('uno\nporta 80');
    await page.getByLabel('Dopo').fill('uno\nporta 8080\ntre');
    await expect(status(page)).toHaveText('Righe aggiunte: 2. Righe tolte: 1.');
    await expect(result(page).locator('.removed')).toContainText('porta 80');
    await expect(result(page).locator('.added')).toHaveCount(2);
    await expect(result(page).locator('mark')).toHaveText(['80', '8080']);
    // The summary stays in sight above a long result.
    await expect(page.locator('#msg + #result')).toHaveCount(1);
  });

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`the result is accessible (${colorScheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto('/it/compare-text/');
      await fill(page, lines(20).join('\n'), lines(20).with(10, 'line x').join('\n'));
      await expect(result(page).locator('mark')).toHaveCount(2);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    });
  }

  test('shows nothing while a text is missing', async ({ page }) => {
    await page.goto('/it/compare-text/');
    await fill(page, 'uno', 'due');
    await expect(result(page)).not.toBeEmpty();
    await page.locator('#after').fill('');
    await expect(result(page)).toBeEmpty();
    await expect(status(page)).toHaveText('');
  });

  test('says when the texts are the same', async ({ page }) => {
    await page.goto('/it/compare-text/');
    await fill(page, 'uno\ndue', 'uno\ndue');
    await expect(status(page)).toHaveText('I testi sono uguali.');
    await expect(result(page)).toBeEmpty();
  });

  // Not fill(), which takes half a minute for texts this long.
  const paste = (page: Page, before: string[], after: string[]) =>
    page.evaluate(
      ([before, after]) => {
        document.querySelector<HTMLTextAreaElement>('#before')!.value = before;
        const box = document.querySelector<HTMLTextAreaElement>('#after')!;
        box.value = after;
        box.dispatchEvent(new Event('input'));
      },
      [before.join('\n'), after.join('\n')],
    );

  for (const [name, before, after] of [
    ['in another order', lines(20_011), lines(20_011).map((_, i, all) => all[(i * 7919) % all.length])],
    ['that would fill the page', ['a'], lines(100_000)],
  ] as const) {
    test(`says when the texts are too different: lines ${name}`, async ({ page }) => {
      await page.goto('/it/compare-text/');
      await paste(page, [...before], [...after]);
      await expect(status(page)).toHaveText('I testi sono troppo diversi per confrontarli.');
      await expect(result(page)).toBeEmpty();
    });
  }

  test('keeps the numbers of long texts apart', async ({ page }) => {
    await page.goto('/it/compare-text/');
    await paste(page, lines(100_000), lines(100_000).with(99_999, 'x'));
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 800 });
      const gap = await result(page)
        .locator('.row')
        .first()
        .evaluate((row) => {
          const edges = [...row.querySelectorAll('.number')].map((n) => {
            const range = document.createRange();
            range.selectNodeContents(n);
            return range.getBoundingClientRect();
          });
          return edges[1].left - edges[0].right;
        });
      expect(gap).toBeGreaterThan(3);
    }
  });

  test('folds unchanged lines and opens them', async ({ page }) => {
    await page.goto('/it/compare-text/');
    await fill(page, lines(20).join('\n'), lines(20).with(10, 'x').join('\n'));
    await expect(result(page).locator('.row')).toHaveCount(8);
    await page.getByText('Mostra 7 righe uguali').click();
    await expect(result(page).locator('.row')).toHaveCount(15);
    await expect(result(page).getByText('line 0', { exact: true })).toBeVisible();
    await expect(result(page).getByRole('listitem')).toHaveCount(15);
    // Still open in the new language, because the texts are the same.
    await page.locator('#lang').selectOption('en');
    await expect(result(page).getByText('Show 7 unchanged lines')).toBeVisible();
    await expect(result(page).locator('.row')).toHaveCount(15);
    await page.locator('#before').fill('other');
    await expect(result(page).locator('details[open]')).toHaveCount(0);
  });

  test('shows pasted HTML as text', async ({ page }) => {
    await page.goto('/it/compare-text/');
    await fill(page, 'a', '<img src=x onerror=alert(1)>');
    await expect(result(page)).toContainText('<img src=x onerror=alert(1)>');
    await expect(result(page).locator('img')).toHaveCount(0);
  });

  test('keeps texts and result when changing language', async ({ page }) => {
    await page.goto('/it/compare-text/');
    await fill(page, 'uno', 'due');
    await expect(status(page)).toHaveText('Righe aggiunte: 1. Righe tolte: 1.');
    await page.locator('#lang').selectOption('en');
    await expect(page).toHaveURL('/en/compare-text/');
    await expect(status(page)).toHaveText('Lines added: 1. Lines removed: 1.');
    await expect(page.getByLabel('Before')).toHaveValue('uno');
    await expect(page.getByLabel('After')).toHaveValue('due');
    await expect(result(page).locator('.added')).toContainText('added');
  });

  test('keeps texts and result after going back', async ({ page }) => {
    await page.goto('/it/compare-text/');
    await fill(page, 'uno', 'due');
    await page.getByRole('navigation').getByRole('link', { name: 'Maiuscole e minuscole' }).click();
    await expect(page).toHaveURL('/it/text-case/');
    await page.goBack();
    await expect(page.locator('#before')).toHaveValue('uno');
    await expect(status(page)).toHaveText('Righe aggiunte: 1. Righe tolte: 1.');
  });

  test('fits a phone, also with very long words', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto('/it/compare-text/');
    await fill(page, 'a'.repeat(500), 'b'.repeat(500));
    await expect(result(page).locator('.row')).toHaveCount(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});

test.describe('JSON', () => {
  const status = (page: Page) => page.getByRole('status');
  const COMPACT = '{"b":1.50,"a":[1,2]}';
  const FORMATTED = '{\n  "b": 1.50,\n  "a": [\n    1,\n    2\n  ]\n}';

  test('formats, compacts and undoes', async ({ page }) => {
    await page.goto('/it/json/');
    await text(page).fill(COMPACT);
    await button(page, 'Formatta').click();
    await expect(text(page)).toHaveValue(FORMATTED);
    await expect(status(page)).toHaveText('JSON valido.');
    await button(page, 'Formatta').click();
    await expect(status(page)).toHaveText('JSON valido.');
    await button(page, 'Compatta').click();
    await expect(text(page)).toHaveValue(COMPACT);
    await button(page, 'Annulla').click();
    await expect(text(page)).toHaveValue(FORMATTED);
    await page.keyboard.press('Control+z');
    await expect(text(page)).toHaveValue(COMPACT);
  });

  test('points at the mistake and keeps the text', async ({ page }) => {
    await page.goto('/it/json/');
    const good = Array.from({ length: 60 }, (_, i) => `"k${i}": ${i},`).join('\n');
    const wrong = `{${good}\n"x" 1}`;
    await text(page).fill(wrong);
    await text(page).evaluate((box) => (box.scrollTop = 0));
    await button(page, 'Formatta').click();
    await expect(status(page)).toHaveText('JSON non valido: controlla la riga 61, colonna 5.');
    await expect(text(page)).toHaveValue(wrong);
    await expect(text(page)).toBeFocused();
    await expect(text(page)).toBeInViewport();
    const box = await text(page).evaluate((t: HTMLTextAreaElement) => [t.selectionStart, t.scrollTop]);
    expect(box[0]).toBe(wrong.indexOf('1}'));
    expect(box[1]).toBeGreaterThan(0);
    // Typing what is missing must not replace a piece of the data.
    await page.keyboard.type(':');
    await expect(text(page)).toHaveValue(wrong.replace('"x" 1}', '"x" :1}'));
  });

  test('says when the text is incomplete', async ({ page }) => {
    await page.goto('/it/json/');
    await text(page).fill('{"a":1\n');
    await button(page, 'Compatta').click();
    await expect(status(page)).toHaveText('JSON incompleto: manca qualcosa alla fine.');
    await expect(text(page)).toHaveValue('{"a":1\n');
  });

  test('has nothing to do without a text', async ({ page }) => {
    await page.goto('/it/json/');
    await expect(button(page, 'Formatta')).toBeDisabled();
    await text(page).fill('  \n');
    await expect(button(page, 'Compatta')).toBeDisabled();
    await text(page).fill('1');
    await expect(button(page, 'Compatta')).toBeEnabled();
  });

  test('keeps the text when changing language', async ({ page }) => {
    await page.goto('/it/json/');
    await text(page).fill(COMPACT);
    await button(page, 'Formatta').click();
    await button(page, 'Annulla').click();
    await page.locator('#lang').selectOption('de');
    await expect(page).toHaveURL('/de/json/');
    await expect(text(page)).toHaveValue(COMPACT);
    await button(page, 'Formatieren').click();
    await expect(text(page)).toHaveValue(FORMATTED);
    await expect(status(page)).toHaveText('Gültiges JSON.');
  });

  test.describe('on a phone', () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 664 } });

    test('shows the message and the mistake, without opening the keyboard', async ({ page }) => {
      await page.goto('/de/json/');
      await text(page).fill(`[${'1,\n'.repeat(60)}1 2]`);
      await text(page).evaluate((box) => (box.scrollTop = 0));
      await button(page, 'Formatieren').tap();
      await expect(status(page)).toHaveText('Ungültiges JSON: Prüfe Zeile 61, Spalte 3.');
      await expect(status(page)).toBeInViewport({ ratio: 0.9 });
      await expect(text(page)).not.toBeFocused();
      await expect(text(page)).toBeEditable();
      expect(await text(page).evaluate((box) => box.scrollTop)).toBeGreaterThan(0);
    });
  });
});

test('works when the browser blocks the storage', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked');
      },
    });
  });
  await page.goto('/');
  await expect(page).toHaveURL('/it/');
  await page.getByRole('switch').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('#lang').selectOption('en');
  await expect(page).toHaveURL('/en/');
  await page.goto('/en/text-case/');
  await text(page).fill('ok');
  await button(page, 'UPPER CASE').click();
  await expect(text(page)).toHaveValue('OK');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('texts are readable and the home page links the languages', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link')).toHaveText(['Italiano', 'English', 'Español', 'Français', 'Deutsch']);
    await page.getByRole('link', { name: 'Italiano' }).click();
    await page.locator('#tools').getByRole('link', { name: 'Maiuscole e minuscole' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cambia maiuscole e minuscole');
    await expect(page.locator('main')).toContainText('non viene inviato a nessun server');
  });
});
