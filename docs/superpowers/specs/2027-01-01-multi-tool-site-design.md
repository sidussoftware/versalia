# Versalia: from one tool to a collection

Status: waiting for approval. Items marked **(call)** were decided by Claude, not by the owner: check those first.

## Intent

Versalia converts text case. It should become a collection of small text tools: the current converter, a text comparison, formatters for JSON, XML and TOML, and room for more. The owner also wants a better structured site, in the code too, so that adding a tool does not mean touching the others.

Reading of the why **(call)**: people can paste texts and configuration files, private ones included, without sending them to an unknown server.

## Goals

- One folder per tool, with its logic, screen, texts and tests. Shared parts exist once.
- One page per tool and language, as plain HTML that search engines can read.
- Formatters change only spacing and line breaks. Comments, long numbers, escapes, duplicate keys and key order stay as they were.
- Everything runs in the browser. No pasted text is stored or sent, and nothing is loaded from other domains.
- Current look, five languages, theme, undo and redo, and security headers stay.

## Non-goals

Accounts, saved texts, sharing links, file upload, converting between formats, schema validation, format options (indent size, sorted keys), ignoring spaces or case in the comparison. YAML, Base64, JWT and other tools come later, one at a time.

## What would make this a failure

- A formatter that silently changes data.
- Losing the pasted text when changing language.
- A tool that needs edits across the code of other tools.

## Approaches considered

| Approach | Trade-off |
|---|---|
| Current plain JavaScript, tidied up | Nothing to install, but our own code for menu, pages and translations grows with each tool |
| **Astro + TypeScript (chosen by the owner)** | Made for sites with many static pages, little JavaScript; one more tool to know, and it differs from the React default in project-standards |
| React + Vite + TypeScript | The project-standards default, but made for single-page apps: separate pages for search engines need extra work, and the site gets heavier |

Consequences accepted with the choice: npm and dependencies, generated pages no longer committed, and a self-hosted copy must be rebuilt after `git pull`.

## Site

| Page | it | en | es | fr | de |
|---|---|---|---|---|---|
| Tool list | `/it/` | `/en/` | `/es/` | `/fr/` | `/de/` |
| Text case | `maiuscole` | `text-case` | `mayusculas` | `majuscules` | `gross-kleinschreibung` |
| Comparison | `confronta-testi` | `compare-text` | `comparar-textos` | `comparer-textes` | `texte-vergleichen` |
| Formatters | `json`, `xml`, `toml` in every language |

- `/` still redirects to the saved or browser language.
- `/<language>/` must always answer 200: the health check on the server uses `/it/`, and its Compose file is copied by hand.
- **Tool list:** name and one-line description of each tool, each a link.
- **Every page:** site name (link to the list), menu of tools, language, theme, and the privacy notice at the bottom. Each page has its own title, description, canonical and `hreflang` links.
- **Changing language** goes to the same tool in the new language and keeps the text and the undo history, as today. **(call)** Fetch the page in the new language and replace the translated texts, title, menu links and address, without a reload. If the fetch fails, keep the page as it is and say so.

## Tools

### Text case

Same rules, same buttons, same texts. The current conversion tests are kept with the same expected results.

### Comparison

- Two labelled text boxes, "before" and "after", side by side on wide screens and stacked on phones.
- The result updates shortly after typing stops **(call)**. It is one column with line numbers; changed words inside a changed line are highlighted.
- Added and removed lines are marked with `+` and `−`, not by colour alone, and have a text for screen readers.
- Long unchanged parts are folded, leaving 3 lines around each change, and can be opened **(call)**.
- Same texts: say they are the same. Both boxes empty: show nothing.
- Time limit of 3 seconds: then say that the texts are too different to compare **(call)**. The page must not freeze.

### Formatters

One shared screen: a text box, *Format*, *Compact* (JSON and XML), *Copy*, *Undo*, *Redo*, *Clear*. Indent is 2 spaces **(call)**.

On an error the text stays untouched, and a message gives the line and, when known, the column.

| | Check | Format | Found while testing |
|---|---|---|---|
| JSON | Strict JSON: comments and trailing commas are errors | `jsonc-parser`, which edits only the spacing | `JSON.parse` + `JSON.stringify` would corrupt long numbers and drop duplicate keys |
| XML | The browser's own parser | Our own small formatter | `xml-formatter` rejects a valid file with a plain `<!DOCTYPE r>` and accepts `<a><b></a>` |
| TOML | `toml-eslint-parser` (about 10 KB compressed) | Our own, on that parser's tokens | The Prettier plugin 2.x weighs about 10 MB compressed, 4.x needs WebAssembly, which our security policy blocks |

- **XML:** an element that mixes text and tags, `xml:space="preserve"`, CDATA and comments keep their content exactly. Only whitespace between tags is rewritten. The line number comes from the browser's error message: if it cannot be read, show the message without it.
- **TOML:** one space around `=`, no trailing spaces, at most one blank line in a row, arrays over several lines indented. Values, strings and comments are copied as written, and lines with content are never joined or split.

## Code

```
src/
  tools/<tool>/     logic (no page access), screen, texts in 5 languages, tests
  tools/index.ts    the list of tools: the only shared file to edit for a new one
  shared/           page frame, menu, theme, language, text box with undo, copy
  pages/            redirect page, tool list, one route for all tools
public/             fonts, icon
e2e/                browser tests
```

- The logic of each tool is plain TypeScript functions, text in and text or error out, testable without a browser.
- TypeScript strict. Texts are typed, so a missing translation is a build error.
- Pages are made from `tools/index.ts`: adding a tool there creates its pages, menu entry and list entry.
- No UI framework. React only if a future tool really needs it.

## Security, build and deploy

- The Content-Security-Policy stays as strict as now: no `unsafe-inline`, no `unsafe-eval`, no WebAssembly. Astro must write scripts and styles to files; the theme script and the redirect script stay inline, by hash. The check that compares hashes with `nginx.conf` runs on the built pages.
- `SITE_HOST` stays the literal that nginx replaces. Build those addresses as strings: URL parsing turns them into lower case.
- Node version in `.nvmrc`: 24, as in project-standards. Astro 7 needs 22.23.4 or later.
- The Dockerfile builds the site, then copies it into nginx. Image name, port, health check and server files do not change.
- `deploy.yml` stays: tests on every pull request, deploy on every push to `main`. The `test` job runs `npm ci`, then `lint`, `typecheck`, `test`, `build` and the browser tests.
- Dependabot also covers npm.
- The licence texts of the libraries sent to the browser are published with the site.
- **Self-hosting (call):** `compose.yaml` builds the image on the spot, because the published one cannot be pulled without a login. Updating becomes `git pull` and `docker compose up -d --build`, with no Node to install. An existing copy must follow a short migration note in `DEPLOY.md`, or a plain `git pull` would leave it without pages.

## Tests

- **Logic (Vitest):** the current conversion tests; for each formatter, tricky samples, wrong input with the expected line, formatting twice gives the same result, and the input without layout spaces equals the output without them. Long inputs stay fast, as today.
- **Texts:** same keys in every language, unique addresses per language.
- **Browser (Playwright):** served by nginx with the real configuration: each tool once, language change keeps text and undo, saved theme and language, no console errors, no request to other domains, no automatic accessibility errors (axe). These replace the fake page in `test.js`.

## Steps

Each step is its own pull request and can go live alone.

1. **Move to Astro with nothing changed for visitors** **(call)**: same pages, addresses and look. This separates "did the move break something?" from "do we like the new site?".
2. **Tool list, menu and comparison.** The converter moves to its own address. From here `/it/` is the list.
3. **JSON.**
4. **XML.**
5. **TOML.**

Each step updates README, DEPLOY.md and CLAUDE.md where they change. The privacy notice stays true as it is; change it only if something stored, logged or sent changes.

Going back: re-run the previous deploy, as now. Self-hosted copies check out an older commit and rebuild.

## Left to the builder

File names inside the folders, wording of the new texts, the exact look of menu, list and comparison within the current style, and library versions. If ESLint or `astro check` does not support TypeScript 7 yet, use the newest version they support.
