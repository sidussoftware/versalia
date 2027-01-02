# Versalia: from one tool to a collection

Status: approved. Items marked **(call)** were decided by Claude, not by the owner: check those first.

## Intent

Versalia converts text case. It should become a collection of small text tools: the current converter, a text comparison, formatters for JSON, XML and TOML, and room for more. The owner also wants a better structured site, in the code too, so that adding a tool does not mean touching the others. Installing and updating must be as simple as possible: one Docker image, and no deploy from GitHub for now.

Reading of the why **(call)**: people can paste texts and configuration files, private ones included, without sending them to an unknown server.

## Goals

- One folder per tool, with its logic, screen, texts and tests. Shared parts exist once.
- One page per tool and language, as plain HTML that search engines can read.
- Formatters change only spacing and line breaks. Comments, long numbers, escapes, duplicate keys and key order stay as they were.
- Everything runs in the browser. No pasted text is stored or sent, and nothing is loaded from other domains.
- Installing or updating takes one Docker image and one Compose file: no clone of the repository, no build and no Node on the server.
- Current look, five languages, theme, undo and redo, and security headers stay.

## Non-goals

Deploying to a server from GitHub, accounts, saved texts, sharing links, file upload, converting between formats, schema validation, format options (indent size, sorted keys), ignoring spaces or case in the comparison. YAML, Base64, JWT and other tools come later, one at a time.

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

Consequences accepted with the choice: npm and dependencies, generated pages no longer committed.

## Site

| Page | Address |
|---|---|
| Tool list | `/<language>/` |
| Text case | `/<language>/text-case/` |
| Comparison | `/<language>/compare-text/` |
| Formatters | `/<language>/json/`, `/<language>/xml/`, `/<language>/toml/` |

- Decided by the owner: one address per language (`it`, `en`, `es`, `fr`, `de`), so search engines list each of them, but the tool part is the same in every language.
- `/` still redirects to the saved or browser language.
- `/<language>/` must always answer 200: the health check uses `/it/`.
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
- Same texts: say they are the same. A box is empty: show nothing **(call)**, or the first text pasted would appear as all removed.
- Time limit of half a second: then say that the texts are too different to compare **(call)**. Measured: 100,000 lines with 100 changes take 46 ms, so the limit only stops very unusual texts, and the page does not freeze. The same message appears when the result has more than 10,000 rows, because drawing them takes longer than comparing.

### Formatters

One shared screen: a text box, *Format*, *Compact* (JSON and XML), *Copy*, *Undo*, *Redo*, *Clear*. Indent is 2 spaces **(call)**.

On an error the text stays untouched, and a message gives the line and, when known, the column.

| | Check | Format | Found while testing |
|---|---|---|---|
| JSON | Strict JSON: comments and trailing commas are errors | Our own small function, which copies the tokens and writes new spacing | `JSON.parse` + `JSON.stringify` would corrupt long numbers and drop duplicate keys. `jsonc-parser` is correct but takes 4.5 s for 0.3 MB |
| XML | The browser's own parser | Our own small formatter | `xml-formatter` rejects a valid file with a plain `<!DOCTYPE r>` and accepts `<a><b></a>` |
| TOML | `toml-eslint-parser` (about 10 KB compressed) | Our own, on that parser's tokens | The Prettier plugin 2.x weighs about 10 MB compressed, 4.x needs WebAssembly, which our security policy blocks |

- **XML:** an element that mixes text and tags, `xml:space="preserve"`, CDATA and comments keep their content exactly. Only whitespace between tags is rewritten. The line number comes from the browser's error message: if it cannot be read, show the message without it.
- **TOML:** one space around `=`, no trailing spaces, at most one blank line in a row, arrays and inline tables over several lines indented, everything else at the margin **(call)**. Values, strings and comments are copied as written, and lines with content are never joined or split.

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

## Security and build

- The Content-Security-Policy stays as strict as now: no `unsafe-inline`, no `unsafe-eval`, no WebAssembly. Astro must write scripts and styles to files; the theme script and the redirect script stay inline, by hash. The check that compares hashes with `nginx.conf` runs on the built pages.
- `SITE_HOST` stays the literal that nginx replaces. Build those addresses as strings: URL parsing turns them into lower case.
- Node version in `.nvmrc`: 24, as in project-standards. Astro 7 needs 22.23.4 or later.
- The `test` job runs `npm ci`, then `lint`, `typecheck`, `test`, `build` and the browser tests, on every pull request and every push to `main`.
- Dependabot also covers npm.
- The licence texts of the libraries sent to the browser are published with the site.

## Docker image and deploy

Decided by the owner: a Docker image, and no deploy from GitHub for now. Reading of it **(call)**: GitHub still builds and publishes the image, but never connects to the server.

- **Image:** the Dockerfile builds the site with Node, then copies only the result into nginx, with `nginx.conf` and the health check inside. Everything needed is in the image.
- **Publishing:** after the tests pass on `main`, GitHub publishes `ghcr.io/sidussoftware/versalia` as `latest` and with the version, when `package.json` has a new one. It needs no secrets of ours.
- **Public image (call):** the repository is already public, so the image can be too, and no server needs a login. Today it is not: the owner changes this once, in the package settings on GitHub.
- **One Compose file** for everybody, `compose.yaml`, with the image, the IP and port from `.env`, and log limits. `deploy/` goes away, and so does the choice between options A and B.
- **Install:** download `compose.yaml`, write the IP in `.env`, run `docker compose up -d`.
- **Update:** `docker compose pull && docker compose up -d`, when the owner decides.
- **Go back:** set `VERSALIA_TAG` in `.env` to an earlier version and run `docker compose up -d`.
- **What is lost:** merging no longer updates the site, and there is no automatic return to the previous version if the new one fails.
- **Removed from the workflow:** the SSH deploy. Afterwards the owner deletes the `DEPLOY_*` secrets and variables on GitHub, and removes the deploy key from both servers.
- **Moving the current server and existing copies:** `DEPLOY.md` explains it once. Stop the old container first, because the port is the same; the site is offline for a few seconds.

## Tests

- **Logic (Vitest):** the current conversion tests; for each formatter, tricky samples, wrong input with the expected line, formatting twice gives the same result, and the input without layout spaces equals the output without them. Long inputs stay fast, as today.
- **Texts:** same keys in every language.
- **Browser (Playwright):** against the Docker image that will be published: each tool once, language change keeps text and undo, saved theme and language, no console errors, no request to other domains, no automatic accessibility errors (axe). These replace the fake page in `test.js`.

## Steps

Each step is its own pull request and can go live alone, when the owner updates the server.

1. **Move to Astro and to the single image, with nothing changed for visitors** **(call)**: same pages, addresses and look. This separates "did the move break something?" from "do we like the new site?".
2. **Tool list, menu and comparison.** The converter moves to its own address. From here `/it/` is the list.
3. **JSON.**
4. **XML.**
5. **TOML.**

Each step updates README, DEPLOY.md and CLAUDE.md where they change. The privacy notice stays true as it is; change it only if something stored, logged or sent changes.

## Left to the builder

File names inside the folders, wording of the new texts, the exact look of menu, list and comparison within the current style, and library versions. If ESLint or `astro check` does not support TypeScript 7 yet, use the newest version they support.
