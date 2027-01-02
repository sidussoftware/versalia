# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Versalia is a static site of text tools that run in the browser, in five languages. It is built with Astro and TypeScript, without a UI framework, and shipped as one Docker image. Today it has five tools, the case converter, the text comparison and the formatters for JSON, XML and TOML; the design is in `docs/superpowers/specs/`.

It follows the shared standards in <https://github.com/sidussoftware/project-standards>, except where this file says otherwise; the Java, database and React parts do not apply.

## Commands

- `npm run dev`: serve at <http://localhost:4321>. The security policy does not apply there
- `npm run lint`, `npm run typecheck`, `npm test`: style, types, logic. One test file: `npx vitest run src/shared/history.test.ts`
- `npx prettier --write .`: format
- `npm run e2e`: browser tests against the image, which must be running on port 8099 (see README). Rebuild the image first, or they test the old site. One test: `npx playwright test -g "copies"`

## How the pieces fit

- `src/tools/<tool>/` holds everything about one tool: `logic.ts` (pure functions, no page access), `texts.ts` (five languages), the `.astro` screen, `client.ts` (browser script) and `style.css`. `src/shared/` holds what every page uses. Tools do not import from each other.
- `src/tools/index.ts` lists the tools: pages, menu and list page are made from it. Screens do not import `Page.astro`, which the route puts around them: it imports the list, so they would form a circle. The styles of all tools are loaded on every tool page: start their selectors with an id of the tool.
- Texts are typed by language, so a missing translation is a type error. Texts that a script needs go in `script`, in the tool's texts, and are read with `pageTexts()` at the moment of use, because changing language replaces them.
- Changing language does not load a new page, to keep the text and the undo history. `shared/language.ts` fetches the translated page, copies the text and some attributes of the elements marked `data-t`, and sends a `translated` event for what a tool draws by itself. Mark every element that depends on the language, or it stays in the old one. If the two pages come from different versions of the site, nothing changes and a message appears.
- A browser that goes back to a page restores the texts after the scripts have run, without an `input` event: read them again on `pageshow`.
- `shared/Editor.astro` and `shared/editor.ts` are the text box with Copy, Undo, Redo and Clear, for tools that change a text. Undo and redo are our own (`shared/history.ts`), because setting `.value` clears the browser's own history. Ctrl+Z is left to the browser while the user is typing.
- `shared/Formatter.astro` and `shared/formatter.ts` are the screen of a formatter: that text box, plus Format and Compact. The tool gives the function and the texts. If the function throws, the text stays and a message says that it failed.
- A formatter copies the tokens of the text and writes only new spacing: never parse and write values again, which changes long numbers and drops duplicate keys. JSON has no library because `jsonc-parser` takes 4.5 s for 0.3 MB. XML is checked by the browser's `DOMParser`, so `layoutXml` can expect well-formed text; its errors differ between browsers, and between versions of Chromium: GitHub's tests do not use the one installed in Claude's cloud sessions. TOML is checked by `toml-eslint-parser`, which also gives the tokens; it loses a `0` at the very end of a text without a final line break, so we add one, and its stack overflows on one string of more than about 120,000 characters.
- The `titleCase` label must be unchanged by its own title case conversion. Tests check it, and that conversions stay fast on very long runs of punctuation and spaces: avoid regexes that backtrack.

## Serving

- The Content-Security-Policy in `nginx.conf` allows inline scripts and styles only by hash. There are three, marked `is:inline`. After changing one, even only its formatting, the browser tests fail and print the new hash. `astro.config.mjs` keeps all other code in files.
- `SITE_HOST` in the pages is a literal that nginx replaces with the visited domain. Do not hardcode a domain, and do not pass the literal through `new URL`, which changes its case.
- `/it/` must always answer 200: the image's health check uses it.
- The licences of the libraries sent to the browser are in `public/licenses/`. A test fails if one changes with an update: copy it again. Add a new library there and to `src/shared/licenses.test.ts`.
- Fonts in `public/fonts`, and the scripts and styles that Astro names after their content, are cached for 30 days: rename a font file if its content changes.
- Keep the IP in `ports` in `compose.yaml`: without it Docker publishes the port on every interface.

## Release

- The version is in `package.json`. To release, in the pull request: `npm version <major|minor|patch> --no-git-tag-version` and a new section at the top of `CHANGELOG.md`, written for users. Patch: fixes, also those of the base image, which only a new version picks up. Minor: something new, such as a tool. Major: addresses that change, or work by hand on the server.
- Every push to `main` runs all the checks. If the version has no release yet, it publishes the image as `latest` and, for example, `v1.0.0`, then creates the tag and the release. Never create them by hand. GitHub never connects to a server: the owner updates it by hand (`DEPLOY.md`).
- TypeScript stays below 6.1 until `typescript-eslint` supports newer versions. `@playwright/test` is pinned to the version whose browser is installed in Claude's cloud sessions. `@types/node` has the same major version as `.nvmrc`.

## Privacy notice

The site promises that text never leaves the browser, and that there are no cookies or analytics. A change to what is stored, logged or sent must be reflected in the `policy` text of all five languages in `src/shared/texts.ts`, including its "last updated" date.
