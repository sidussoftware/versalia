# Versalia

Converte un testo in maiuscolo, minuscolo, formato frase, titolo e altro, direttamente nel browser: il testo non viene inviato a nessun server.

- Sette formati, con regole per articoli, preposizioni e apostrofi
- Italiano, inglese, spagnolo, francese e tedesco
- Tema chiaro e scuro
- Nessuna dipendenza e nessuna compilazione

## Uso

Apri `site/index.html` nel browser. Per pubblicarlo su un server vedi [DEPLOY.md](DEPLOY.md).

## Sviluppo

- `site/case.js`: conversioni e parole che restano minuscole nei titoli
- `site/i18n.js`: traduzioni dell'interfaccia
- `node test.js`: test

Per aggiungere una lingua servono un blocco in `i18n.js`, una riga in `SMALL` in `case.js` e una voce nel menu di `index.html`.

## Font

[Figtree](https://github.com/erikdkennedy/figtree), con licenza SIL Open Font License 1.1 (`site/fonts/OFL.txt`).
