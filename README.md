# Versalia

Converts text to upper case, lower case, sentence case, title case and more, right in the browser: your text is never sent to a server.

- Seven formats, with rules for articles, prepositions and apostrophes
- Italian, English, Spanish, French and German
- Light and dark theme
- No dependencies and no build step

## Usage

Open `site/index.html` in a browser. To host it on a server, see [DEPLOY.md](DEPLOY.md).

## Development

- `site/case.js`: conversions, and the words that stay lower case in titles
- `site/i18n.js`: interface translations
- `node test.js`: tests

To add a language, add a block to `i18n.js`, a line to `SMALL` in `case.js` and an option to the menu in `index.html`.

## Known limits

Sentence case and title case do not recognize proper nouns, acronyms or German nouns, so these may lose their capitals.

## License

[MIT](LICENSE), except for the [Figtree](https://github.com/erikdkennedy/figtree) font in `site/fonts`, which is under the SIL Open Font License 1.1 (`site/fonts/OFL.txt`).
