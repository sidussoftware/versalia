# Step 1: move to Astro and to a single Docker image

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** the same site as today, built by Astro and TypeScript and shipped as one Docker image, with no deploy from GitHub.

**Architecture:** Astro writes one HTML page per language plus the redirect page. Each tool is a folder with pure logic, texts, a screen and a small browser script; shared parts live in `src/shared`. nginx serves the result from an image that contains everything.

**Tech stack:** Astro 7, TypeScript 6.0, Vitest 5, Playwright 1.63.0 with axe, ESLint 10, Prettier 3, nginx:alpine.

**Spec:** `docs/superpowers/specs/2027-01-01-multi-tool-site-design.md`. This plan covers step 1 only. The tool list, the menu, `tools/index.ts` and the licence page belong to later steps, when there is something to put in them.

## Global constraints

- Nothing changes for visitors: same addresses (`/`, `/it/`, `/en/`, `/es/`, `/fr/`, `/de/`), texts, look and behaviour. The only new text is the message for a failed language change.
- Content-Security-Policy as strict as now: no `unsafe-inline`, no `unsafe-eval`, no WebAssembly. Only the theme script, the redirect script and the redirect page's style stay inline.
- No request to other domains. Only `theme` and `lang` go to `localStorage`, and only when the visitor changes them.
- `SITE_HOST` is written by joining strings, never through `new URL`.
- Node 24 in `.nvmrc`. TypeScript stays below 6.1, because `typescript-eslint` does not support newer versions. `@playwright/test` is exactly 1.63.0, the version whose browser is installed in the cloud environment.
- `npm audit` reports `svgo`, `css-what` and `domutils`, used by Astro only while building. They read only our own files and are not sent to visitors: leave them, do not use `--force`.
- Commits follow Conventional Commits.

## Review focus

Each line has its test in the task named.

1. Two quick language changes: the last one chosen wins (Task 5).
2. No connection while changing language: text, language and address stay, with a message (Task 5).
3. A tab left open across an update, so the fetched page has a different structure: same as a failure, never a half-translated page (Task 5).
4. Browser storage blocked: theme, language and conversions still work (Task 5).
5. JavaScript off: texts are readable, and `/` offers links to the five languages (Task 4).

## Files

```
package.json  package-lock.json  .nvmrc  astro.config.mjs  tsconfig.json
eslint.config.js  .prettierrc.json  .prettierignore  playwright.config.ts
public/icon.svg  public/fonts/*                 moved from site/
src/shared/languages.ts                         language codes and names
src/shared/texts.ts                             texts used by every page
src/shared/history.ts       + history.test.ts   undo and redo, no page access
src/shared/editor.ts                            text box, buttons, Ctrl+Z, copy
src/shared/theme.ts
src/shared/language.ts                          change language without a reload
src/shared/page-texts.ts                        reads the texts that scripts need
src/shared/Page.astro  src/shared/style.css     page frame and look
src/tools/text-case/logic.ts + logic.test.ts
src/tools/text-case/texts.ts  TextCase.astro  client.ts
src/pages/index.astro  src/pages/[lang]/index.astro
e2e/site.spec.ts
```

Removed: `site/`, `build.js`, `test.js`, `src/index.html`, `src/home.html`, `deploy/`, `.github/workflows/deploy.yml`.

---

### Task 1: toolchain and conversion rules

**Files:** create the configuration files above except `playwright.config.ts`, `src/shared/languages.ts`, `src/tools/text-case/logic.ts`, `logic.test.ts`; modify `.gitignore`.

**Produces:**
- `languages.ts`: `LANGS = ['it', 'en', 'es', 'fr', 'de'] as const`, `type Lang`, `LANG_NAMES: Record<Lang, string>`
- `logic.ts`: `type CaseId = 'sentence' | 'lower' | 'upper' | 'capitalized' | 'titleCase' | 'alternating' | 'inverse'`, `CASE_IDS: readonly CaseId[]` in that order, `convert(id: CaseId, text: string, lang: Lang): string`

- [ ] **Step 1:** `npm install -D` astro, @astrojs/check, typescript@~6.0, vitest, eslint, typescript-eslint, eslint-plugin-astro, prettier, prettier-plugin-astro. `package.json`: private, `"type": "module"`, scripts:

```json
"dev": "astro dev",
"build": "astro build",
"lint": "eslint . && prettier --check .",
"typecheck": "astro check",
"test": "vitest run",
"e2e": "playwright test"
```

`astro.config.mjs` needs `trailingSlash: 'always'`, `build.inlineStylesheets: 'never'` and `vite.build.assetsInlineLimit: 0`: the last two keep scripts and styles out of the HTML. `tsconfig.json` extends `astro/tsconfigs/strict`. Prettier: single quotes, width 120; ignore `docs`, `dist`, `site` and `*.md`. ESLint ignores `dist`, `.astro` and `site`. `.gitignore` adds `node_modules/`, `dist/`, `.astro/`, `test-results/`, `playwright-report/`. Vitest looks only in `src/`.

- [ ] **Step 2:** write `logic.test.ts`: every conversion assertion of `test.js` (from `C.sentence('CIAO MONDO…` to the two speed checks) with the same input and expected text, one named test per rule, plus: every conversion of an empty text is empty. The check on the `titleCase` label moves to Task 3.
- [ ] **Step 3:** `npm test` fails: `logic.ts` does not exist.
- [ ] **Step 4:** move the code of `site/case.js` to `logic.ts` with types, without touching rules, word lists or regular expressions. Keep its comments.
- [ ] **Step 5:** `npm test`, `npm run lint`, `npm run typecheck` pass; `node test.js` still prints `ok`.
- [ ] **Step 6:** commit `build: add Astro, TypeScript and the conversion rules`.

### Task 2: undo and redo

**Files:** create `src/shared/history.ts`, `history.test.ts`.

**Produces:** `class History` with `constructor(initial: string)`, `readonly value: string`, `readonly typing: boolean`, `readonly canUndo: boolean`, `readonly canRedo: boolean`, `type(value: string): void` (the visitor typed), `set(value: string): void` (a button changed the text), `undo(): string`, `redo(): string`, `replace(value: string): void` (changes the text without a step: the sample after a language change).

- [ ] **Step 1:** write the tests, from the second half of `test.js`:

```ts
it('makes one step of everything typed between two buttons', () => {
  const h = new History('sample');
  h.type('c'); h.type('ciao'); h.set('CIAO'); h.type('CIAO a'); h.type('CIAO a tutti'); h.set('');
  expect([h.undo(), h.undo(), h.undo(), h.undo()]).toEqual(['CIAO a tutti', 'CIAO', 'ciao', 'sample']);
  expect(h.canUndo).toBe(false);
  expect([h.redo(), h.redo(), h.redo(), h.redo()]).toEqual(['ciao', 'CIAO', 'CIAO a tutti', '']);
  expect(h.canRedo).toBe(false);
});
it('drops the redo steps when new text is typed', () => {
  const h = new History(''); h.set('A'); h.undo(); h.type('b');
  expect(h.canRedo).toBe(false);
});
it('makes no step when a button changes nothing', () => {
  const h = new History('A'); h.set('A');
  expect(h.canUndo).toBe(false);
});
it('forgets the typing step when all of it was deleted', () => {
  const h = new History('a'); h.set('A'); h.type('A b'); h.type('A');
  expect(h.typing).toBe(false); expect(h.undo()).toBe('a');
});
it('replaces the sample without a step', () => {
  const h = new History('ciao'); h.replace('hello');
  expect(h.value).toBe('hello'); expect(h.canUndo).toBe(false);
});
```

- [ ] **Step 2:** `npm test` fails; implement with the rules of `set`, `step` and `oninput` in `site/app.js`; `npm test` passes.
- [ ] **Step 3:** commit `feat: keep undo history in its own module`.

### Task 3: pages

**Files:** create everything else under `src/` and `public/`, except `language.ts`; delete `site/`, `build.js`, `test.js`, `src/index.html`, `src/home.html`; create `src/tools/text-case/texts.test.ts`.

**Consumes:** `convert`, `CASE_IDS`, `History`, `LANGS`, `LANG_NAMES`.

**Produces:**
- `shared/texts.ts`: `interface SharedTexts` with `theme, language, copy, undo, redo, clear, copied, copyFailed, privacy, policyTitle, contact, policy, languageFailed` (all `string`), `SHARED: Record<Lang, SharedTexts>`
- `text-case/texts.ts`: `interface TextCaseTexts` with `title, description, group, input, placeholder, sample` (`string`), `cases: Record<CaseId, string>`, `chars, words, sentences, lines` (`[one: string, other: string]`), `TEXT_CASE: Record<Lang, TextCaseTexts>`
- `Page.astro` props: `lang: Lang`, `title: string`, `description: string`, `path: string` (after the language: `''` now), `scriptTexts: object`; default slot for the tool
- `page-texts.ts`: `pageTexts<T>(): T`, which reads the JSON in `<script type="application/json" id="texts">`. Write `<` as `\u003c` in it
- `editor.ts`: `createEditor(options: { onChange(text: string): void }): { text: string; set(value: string): void; replace(value: string): void; message(text: string): void }`
- The attribute `data-t` on every element whose text or attributes depend on the language, including `<title>`, the description, the canonical link and `#texts`. Task 5 relies on it.

- [ ] **Step 1:** write `texts.test.ts`: for each language, `convert('titleCase', TEXT_CASE[lang].cases.titleCase, lang)` equals the label. Missing keys need no test: they are type errors.
- [ ] **Step 2:** copy every text from `site/i18n.js` unchanged. New `languageFailed`:
  - it `Cambio lingua non riuscito: controlla la connessione e riprova.`
  - en `Could not change language: check your connection and try again.`
  - es `No se pudo cambiar el idioma: comprueba la conexión e inténtalo de nuevo.`
  - fr `Impossible de changer de langue : vérifiez votre connexion et réessayez.`
  - de `Die Sprache konnte nicht geändert werden: Prüfe die Verbindung und versuche es erneut.`
- [ ] **Step 3:** build `Page.astro`, `TextCase.astro`, the two pages, `theme.ts`, `editor.ts` and `client.ts` from `src/*.html` and `site/app.js`: same elements, ids, order, classes and ARIA attributes, so the style sheet applies as it is. The three inline pieces use `is:inline`. The font addresses in `style.css` become `/fonts/…`.
- [ ] **Step 4:** `npm run lint`, `typecheck`, `test` and `build` pass. `dist/` holds `index.html` and five `<lang>/index.html`. `grep -L 'https://SITE_HOST/' dist/index.html dist/*/index.html` prints nothing.
- [ ] **Step 5:** commit `refactor!: build the site with Astro`.

### Task 4: image and browser tests

**Files:** modify `Dockerfile`, `.dockerignore`, `nginx.conf`; create `playwright.config.ts`, `e2e/site.spec.ts`.

**Produces:** an image that answers on port 80 and reports its own health; `BASE_URL` (default `http://127.0.0.1:8099`) chooses what the browser tests visit.

- [ ] **Step 1:** install `@playwright/test@1.63.0` and `@axe-core/playwright`. Write `e2e/site.spec.ts`. In every test, console errors, page errors and requests to another host make it fail. Tests:
  - `every page opens without errors`: `/` and the five languages; no axe violations in light and dark theme
  - `sends the security headers`: the five headers on `/it/`, `/it` redirects to `/it/`, `/it/nope` is 404, a font has `max-age=2592000`
  - `goes to the browser language, then to the saved one`
  - `remembers the theme`
  - `converts, undoes, redoes, clears and copies`, with the buttons and with Ctrl+Z and Ctrl+Y
  - `counts characters, words, sentences and lines`: `Ciao. Come va?\nBene` in Italian gives `19 caratteri, 4 parole, 3 frasi, 2 righe`
  - `works as plain pages without JavaScript`: `/` shows five links, `/it/` shows title and privacy notice
- [ ] **Step 2:** Dockerfile: a `node:24-alpine` stage runs `npm ci` and `npm run build`; the final `nginx:alpine` stage copies `nginx.conf` and `dist`, and has

```dockerfile
HEALTHCHECK --interval=10s --timeout=5s --retries=3 CMD wget -qO /dev/null http://127.0.0.1/it/
```

`.dockerignore` lets in only what the build needs.
- [ ] **Step 3:** `docker build -t versalia . && docker run -d --rm --name versalia-test -p 127.0.0.1:8099:80 versalia`, then `npm run e2e`. In a cloud session the build cannot reach npm by itself: pass the proxy and its certificate as described in `/root/.ccr/README.md`, without committing any of it. If an inline piece changed, the browser error prints the hash for `nginx.conf`. Fix until all pass. If axe finds a problem the live site already has, fix it when the fix is not visible; otherwise stop and ask the owner.
- [ ] **Step 4:** prove that the tests can fail: remove one hash from `nginx.conf`, rebuild, see `every page opens without errors` fail, put it back.
- [ ] **Step 5:** `docker inspect -f '{{.State.Health.Status}}' versalia-test` prints `healthy`. Commit `feat: build the whole site into the Docker image`.

### Task 5: change language without a reload

**Files:** create `src/shared/language.ts`; modify `client.ts`, `e2e/site.spec.ts`.

**Consumes:** `data-t`, `languageFailed`, `pageTexts`, `editor.replace`, `editor.message`.

**Produces:** `onLanguageChange(options: { done(lang: Lang): void; failed(): void }): void`

- [ ] **Step 1:** add the tests:
  - `changing language keeps text and undo`: type, convert, change to French; text stays, undo works, address is `/fr/`, `<html lang>`, title and buttons are French, no page load happened
  - `translates the sample only if untouched`
  - `the last of two quick changes wins`: delay the answer for `/en/`, choose `en` then `fr`; the page ends in French
  - `keeps everything when the page cannot be fetched`, and the same when the fetched page has fewer `data-t` elements: text, language, menu choice and address stay, the message appears, and nothing is saved
  - `works with storage blocked`: `localStorage` throws on every access
- [ ] **Step 2:** see them fail, then implement. Fetch `/<new language>/<same path>`; refuse a bad status or a different number of `data-t` elements; check both **before** changing anything. Then copy, element by element, the text and the attributes `aria-label`, `title`, `placeholder`, `href`, `content`; set `<html lang>`, save `lang`, and change the address with `history.replaceState`. Ignore the answer if a newer change has started.
- [ ] **Step 3:** rebuild the image, all tests pass. Commit `feat: change language by fetching the translated page`.

### Task 6: publish the image, remove the deploy

**Files:** create `.github/workflows/ci.yml`; delete `.github/workflows/deploy.yml` and `deploy/`; rewrite `compose.yaml`, `.env.example`, `DEPLOY.md`; update `README.md`, `CLAUDE.md`, `.github/dependabot.yml`.

- [ ] **Step 1:** `ci.yml`, on pull requests and pushes to `main`, with the action versions already pinned in `deploy.yml` and, for `setup-node`, in project-standards:
  - `test`: `npm ci`, lint, typecheck, test, `docker build`, run the image on port 8099, `npx playwright install --with-deps chromium`, `npm run e2e`. Read-only permissions.
  - `publish`, only on `main` and after `test`: build and push `ghcr.io/sidussoftware/versalia:latest` and `:<commit id>`. It rebuilds from the same commit and lock file, so that pull requests never hold a permission to publish.
- [ ] **Step 2:** `compose.yaml`: service `versalia`, image `ghcr.io/sidussoftware/versalia:${VERSALIA_TAG:-latest}`, `restart: unless-stopped`, port `${VERSALIA_IP:?…}:${VERSALIA_PORT:-8090}:80` with the comment on why the IP stays, log limits 10m × 5. Check it with a local tag: `docker compose up -d --wait` ends healthy, and `docker compose config` fails without `VERSALIA_IP`.
- [ ] **Step 3:** rewrite `DEPLOY.md`: install, update, go back, remove, connect the domain, troubleshooting. Say how to run Docker as `appsvc` where it is rootless. Add a section for moving from each old setup: stop the old container first, delete the old files, write the new `.env`. Add the owner's one-time list: make the package public, delete the `DEPLOY_*` secrets and variables, remove the deploy key from both servers.
- [ ] **Step 4:** `README.md` and `CLAUDE.md` describe the new commands, folders and release. `CLAUDE.md` drops what is no longer true: generated pages, shared globals, the fake page, both setups, deploy on push. Dependabot adds `npm`, weekly.
- [ ] **Step 5:** `grep -rnE 'build\.js|test\.js|site/|deploy\.sh|docker-compose\.yml|DEPLOY_HOST' --exclude-dir={node_modules,dist,docs,.git} .` finds only the migration section. Commit `ci!: publish one image and stop deploying from GitHub`.

### Task 7: compare with the live site

No files: a throwaway script outside the repository.

- [ ] **Step 1:** for the five languages, in light and dark theme, at 1280 and 390 pixels wide, compare screenshots of the live site and of the new image, and the visible text, titles, descriptions and `hreflang` links. Expected: no differences.
- [ ] **Step 2:** run the whole set again from a clean clone: `npm ci`, lint, typecheck, test, image, e2e. Push the branch. A pull request only when the owner asks.
