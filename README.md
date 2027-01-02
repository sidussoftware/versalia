# Versalia

Text tools that run right in the browser: your text is never sent to a server.

- **Text case** (`/en/text-case/`): upper case, lower case, sentence case, title case and more, with rules for articles, prepositions and apostrophes, and with undo and redo
- **Compare texts** (`/en/compare-text/`): the differences between two texts, line by line and word by word
- **Format JSON** (`/en/json/`): formats, compacts and checks JSON, and shows where the mistake is. Numbers, keys and texts stay exactly as written
- **Format XML** (`/en/xml/`): formats, compacts and checks XML, and shows where the mistake is. Only the spaces between tags change; an element with text keeps its content exactly
- **Format TOML** (`/en/toml/`): tidies up and checks TOML, and shows where the mistake is. Values and comments stay exactly as written

On every page:

- Italian, English, Spanish, French and German
- Light and dark theme
- A separate address for each language, so search engines can list them all
- No cookies, no analytics, nothing loaded from other sites

## Run it

The site is one Docker image. To try it on <http://localhost:8090>:

```bash
docker run --rm -p 127.0.0.1:8090:80 ghcr.io/sidussoftware/versalia
```

[DEPLOY.md](DEPLOY.md) explains how to host it on a server.

## Development

It is an [Astro](https://astro.build) site in TypeScript. It needs the Node version in `.nvmrc`.

| Command | What it does |
|---|---|
| `npm ci` | Installs the tools |
| `npm run dev` | Serves the site at <http://localhost:4321> while you edit |
| `npm run lint`, `npm run typecheck`, `npm test` | Check style, types and logic |
| `npm run e2e` | Tests the image in a browser: see below |

The browser tests visit the real image, security policy included:

```bash
docker build -t versalia . && docker run -d --rm --name versalia-test -p 127.0.0.1:8099:80 versalia
```

```bash
npx playwright install chromium && npm run e2e
```

- `src/tools/<tool>/`: one folder for each tool, with its rules, texts, screen and tests
- `src/shared/`: page frame, look, theme, language, text box with undo
- `src/pages/`: the addresses of the site
- `e2e/`: browser tests

To add a tool, create its folder and add it to `src/tools/index.ts`, which makes its pages, its menu entry and its place in the list. Add its address to `PATHS` in `e2e/site.spec.ts` too, so that the browser tests open it in every language.

To add a language, add it to `src/shared/languages.ts`: `npm run typecheck` then lists every text that is missing.

## Versions

[CHANGELOG.md](CHANGELOG.md) lists what changes in each version. A merge into `main` with a new version in `package.json` publishes the image and a [release](https://github.com/sidussoftware/versalia/releases).

## Privacy notice

The notice at the bottom of each page names sidussoftware. If you host your own copy, change the contact in `src/shared/Page.astro`, check that the text in `src/shared/texts.ts` matches your server, and build your own image with `docker build`.

## Known limits

Sentence case and title case do not recognize proper nouns, acronyms or German nouns, so these may lose their capitals.

## License

[MIT](LICENSE), except for the [Figtree](https://github.com/erikdkennedy/figtree) font in `public/fonts`, which is under the SIL Open Font License 1.1 (`public/fonts/OFL.txt`), and the libraries [diff](https://github.com/kpdecker/jsdiff) (BSD 3-Clause), [toml-eslint-parser](https://github.com/ota-meshi/toml-eslint-parser) (MIT) and [eslint-visitor-keys](https://github.com/eslint/js) (Apache 2.0). Their licences are in `public/licenses/`.
