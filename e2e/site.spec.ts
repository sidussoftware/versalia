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

const text = (page: Page) => page.locator('#text');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test.describe('pages', () => {
  for (const colorScheme of ['light', 'dark'] as const) {
    for (const lang of LANGS) {
      test(`/${lang}/ opens without errors and is accessible (${colorScheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme });
        await page.goto(`/${lang}/`);
        await expect(page.locator('html')).toHaveAttribute('lang', lang);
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

  test('puts the visited domain in the links for search engines', async ({ request, baseURL }) => {
    const html = await (await request.get('/it/')).text();
    expect(html).not.toContain('SITE_HOST');
    expect(html).toContain(`<link rel="canonical" href="https://${new URL(baseURL!).hostname}/it/"`);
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

test('remembers the theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/it/');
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
  await page.goto('/it/');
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
  await page.route('**/it/', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replaceAll(' disabled', '') });
  });
  await page.goto('/it/');
  await expect(button(page, 'Annulla')).toBeDisabled();
  await expect(button(page, 'Ripeti')).toBeDisabled();
});

test('undoes and redoes with the keyboard', async ({ page }) => {
  await page.goto('/it/');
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
  await page.goto('/it/');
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
  await page.goto('/it/');
  await text(page).fill('ciao');
  await button(page, 'Copia').click();
  await expect(page.getByRole('status')).toContainText('Copia non riuscita');
  expect(await text(page).evaluate((t: HTMLTextAreaElement) => t.selectionEnd)).toBe(4);
});

test('counts characters, words, sentences and lines', async ({ page }) => {
  await page.goto('/it/');
  await text(page).fill('Ciao. Come va?\nBene');
  await expect(page.locator('#stats')).toHaveText('19 caratteri, 4 parole, 3 frasi, 2 righe');
  await text(page).fill('👍');
  await expect(page.locator('#stats')).toHaveText('1 carattere, 1 parola, 0 frasi, 1 riga');
});

test.describe('changing language', () => {
  const language = (page: Page) => page.locator('#lang');

  test('keeps text and undo, without loading a new page', async ({ page }) => {
    await page.goto('/it/');
    await page.evaluate(() => Object.assign(window, { samePage: true }));
    await text(page).fill('ciao mondo');
    await button(page, 'MAIUSCOLO').click();
    await language(page).selectOption('fr');

    await expect(page).toHaveURL('/fr/');
    await expect(page).toHaveTitle('Versalia: Changer majuscules et minuscules');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /Convertissez/);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/fr\/$/);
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
    await page.goto('/it/');
    await language(page).selectOption('en');
    await expect(text(page)).toHaveValue(/^this is a sample text/);
    await expect(button(page, 'Undo')).toBeDisabled();
    await text(page).fill('mine');
    await language(page).selectOption('de');
    await expect(page).toHaveURL('/de/');
    await expect(text(page)).toHaveValue('mine');
    await button(page, 'Rückgängig').click();
    await expect(text(page)).toHaveValue(/^this is a sample text/);
  });

  test('ends with the last of two quick changes', async ({ page }) => {
    await page.goto('/it/');
    let answerEnglish = () => {};
    await page.route('**/en/', async (route) => {
      await new Promise<void>((resolve) => (answerEnglish = resolve));
      await route.continue();
    });
    const late = page.waitForRequest('**/en/');
    await language(page).selectOption('en');
    await late;
    await language(page).selectOption('fr');
    await expect(page).toHaveURL('/fr/');
    const answered = page.waitForResponse('**/en/');
    answerEnglish();
    await (await answered).finished();
    await expect(language(page)).toHaveValue('fr');
    await expect(page).toHaveURL('/fr/');
    await expect(button(page, 'Annuler')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('lang'))).toBe('fr');
  });

  // The buttons or texts may have changed with the scripts: a tab left open must not mix two versions.
  test('changes nothing when the page comes from a newer version of the site', async ({ page }) => {
    await page.goto('/it/');
    await page.route('**/en/', async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(/\/_astro\/TextCase[^"]+\.js/, '/_astro/TextCase.newer.js');
      await route.fulfill({ response, body });
    });
    await page.locator('#lang').selectOption('en');
    await expect(page.getByRole('status')).toContainText('Cambio lingua non riuscito');
    await expect(page).toHaveURL('/it/');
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
        await page.goto('/it/');
        await page.route('**/en/', (route) => (answer ? route.fulfill(answer) : route.abort()));
        await text(page).fill('ciao');
        await language(page).selectOption('en');
        await expect(page.getByRole('status')).toHaveText(
          'Cambio lingua non riuscito: controlla la connessione. Se non basta, copia il testo e ricarica la pagina.',
        );
        await expect(text(page)).toHaveValue('ciao');
        await expect(language(page)).toHaveValue('it');
        await expect(page).toHaveURL('/it/');
        await expect(page).toHaveTitle('Versalia: Cambia maiuscole e minuscole');
        expect(await page.evaluate(() => localStorage.length)).toBe(0);
      });
    });
  }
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
    await expect(page.locator('hgroup')).toContainText('Cambia maiuscole e minuscole');
    await expect(page.locator('main')).toContainText('non viene inviato a nessun server');
  });
});
