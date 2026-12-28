# Versalia

Converts text to upper case, lower case, sentence case, title case and more, right in the browser: your text is never sent to a server.

- Seven formats, with rules for articles, prepositions and apostrophes
- Italian, English, Spanish, French and German
- Light and dark theme
- A separate address for each language, so search engines can list them all
- No dependencies

## Usage

Run `python3 -m http.server -d site` and open <http://localhost:8000>. To host it on a server, see [DEPLOY.md](DEPLOY.md).

## Development

- `site/case.js`: conversions, and the words that stay lower case in titles
- `site/i18n.js`: interface translations
- `src/`: page templates
- `node build.js`: writes the pages in `site/` from the templates and translations
- `node test.js`: tests

Do not edit the `index.html` files in `site/`: change `src/`, run `node build.js` and commit the result.

To add a language, add a block to `i18n.js`, a line to `SMALL` in `case.js`, an option to the menu in `src/index.html` and a link in `src/home.html`, then run `node build.js`.

## Privacy notice

The notice at the bottom of each page names sidussoftware. If you host your own copy, change the contact in `src/index.html` and check that the text in `site/i18n.js` matches your server.

## Known limits

Sentence case and title case do not recognize proper nouns, acronyms or German nouns, so these may lose their capitals.

## License

[MIT](LICENSE), except for the [Figtree](https://github.com/erikdkennedy/figtree) font in `site/fonts`, which is under the SIL Open Font License 1.1 (`site/fonts/OFL.txt`).
