# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Versalia is a static, dependency-free site that converts text case in the browser, in five languages. There is no `package.json`, bundler or linter; Node is used only for the build and the tests.

It follows the shared standards in <https://github.com/sidussoftware/project-standards>, except where this file says otherwise; the Java, database and React parts do not apply.

## Commands

- `node build.js`: regenerate the pages in `site/` from `src/` and `site/i18n.js`
- `node test.js`: run all tests; prints `ok`. It is one plain `assert` script, so it stops at the first failure and there is no way to run a single test
- `python3 -m http.server -d site`: serve at <http://localhost:8000>

## Generated pages

Never edit `site/**/index.html` by hand. They are generated but committed, because both deploy methods serve `site/` as is. After changing `src/`, `build.js` or `site/i18n.js`, run `node build.js` and commit the result: `test.js` fails if the committed pages differ from the build output.

`.gitattributes` forces LF on every platform, because that comparison includes line endings.

`src/index.html` is the template for each language page; `src/home.html` is the root page, which redirects to a language. The build fails on a `{{placeholder}}` with no value.

## How the pieces fit

- `case.js`, `i18n.js` and `app.js` are classic scripts sharing globals (`CASES`, `I18N`), loaded in that order. The first two also export through `module.exports`, for the build and the tests.
- The keys of `CASES` in `case.js`, the `data-i` attributes on the buttons in `src/index.html` and the label keys in `i18n.js` must match: `app.js` uses `data-i` both to pick the conversion and to translate the label.
- Interface text is applied twice: by the build, and by `setLang` in `app.js`, which switches language without a reload to keep the text and undo history. New `data-i` text is handled automatically; a new translated attribute (such as `aria-label`) must also be added to `setLang`.
- Every language in `i18n.js` must have the same keys in the same order, and its `titleCase` label must be unchanged by its own title case conversion. Tests check both.
- To add a language, add a block to `i18n.js` and a line to `SMALL` in `case.js`, then build.
- Undo and redo are custom (`past`/`future` in `app.js`), because setting `.value` clears the browser's own history. Ctrl+Z is left to the browser while the user is typing.
- `test.js` runs `app.js` in a `vm` with a minimal fake DOM. If `app.js` uses a new DOM or browser API while loading or in a tested handler, extend that fake.
- Tests also check that conversions stay fast on very long runs of punctuation, spaces and blank lines, so avoid regexes that backtrack in `case.js`.

## Serving and deploy

- `SITE_HOST` in the generated pages is a literal that nginx replaces with the visited domain (`sub_filter` in `nginx.conf`). Do not hardcode a domain.
- The Content-Security-Policy in `nginx.conf` allows inline scripts and styles only by hash. After changing one in `src/`, `test.js` fails and prints the new hash.
- Fonts are cached for 30 days: rename a font file if its content changes.
- The two Compose files are separate setups: the root `compose.yaml` mounts `site/` into stock nginx for self-hosting, while `deploy/docker-compose.yml` runs the GHCR image on the sidussoftware server.
- Every push to `main` runs the tests and then, if the `DEPLOY_HOST` repository variable is set, deploys to production (`.github/workflows/deploy.yml`).
- Changes to `deploy/docker-compose.yml` are not deployed automatically: it must be copied to the server by hand. `deploy.sh` lives on the server, not in this repo, and expects the service to be named `app`.
- Keep the IP in `ports` in both Compose files: without it Docker publishes the port on every interface.

## Privacy notice

The site promises that text never leaves the browser, and that there are no cookies or analytics. A change to what is stored, logged or sent must be reflected in the `policy` text of all five languages in `i18n.js`, including its "last updated" date.
