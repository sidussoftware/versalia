// node test.js
const { strictEqual: eq } = require('assert');
const C = require('./site/case.js');
const I18N = require('./site/i18n.js');
eq(C.sentence('CIAO MONDO. come STAI? «bene»\nè tardi, 3.5 km. 3 mele'), 'Ciao mondo. Come stai? «Bene»\nÈ tardi, 3.5 km. 3 mele');
eq(C.lower('PERCHÉ NO'), 'perché no');
eq(C.upper('perché no'), 'PERCHÉ NO');
eq(C.capitalized("l'amico della città, un po' DON'T"), "L'Amico Della Città, Un Po' Don't");
eq(C.titleCase("la storia dell'arte e l’amico di roma: il ritorno", 'it'), "La Storia dell'Arte e l’Amico di Roma: Il Ritorno");
eq(C.alternating('ciao mondo'), 'cIaO mOnDo');
eq(C.inverse('Ciao MONDO è 1'), 'cIAO mondo È 1');
eq(C.titleCase("d'un amico e d'un cane", 'it'), "D'un Amico e d'un Cane");
eq(C.titleCase("the lord of the rings: what it's for", 'en'), "The Lord of the Rings: What It's For");
eq(C.titleCase('¿la casa de los espíritus?', 'es'), '¿La Casa de los Espíritus?');
eq(C.titleCase("l'école des femmes, aujourd'hui qu'elle", 'fr'), "L'École des Femmes, Aujourd'hui Qu'Elle");
eq(C.titleCase('die leiden des jungen werther', 'de'), 'Die Leiden des Jungen Werther');
eq(C.titleCase('la mia e-mail', 'it'), 'La Mia E-Mail');
eq(C.titleCase('arc-en-ciel', 'fr'), 'Arc-en-Ciel');
eq(C.titleCase("vedi 'l'amico' di roma", 'it'), "Vedi 'l'Amico' di Roma");
eq(C.titleCase('casa          di roma', 'it'), 'Casa          di Roma');
eq(C.titleCase('the end          of it', 'en'), 'The End          of It');
eq(C.sentence("YES, I'M IN, i.e., HERE. so am I.", 'en'), "Yes, I'm in, i.e., here. So am I.");
for (const l in I18N) {
  eq(Object.keys(I18N[l]).join(), Object.keys(I18N.it).join(), l);
  eq(C.titleCase(I18N[l].titleCase, l), I18N[l].titleCase);
}
for (const f of Object.values(C)) eq(f('', 'it'), '');
// Long runs of punctuation or blank lines must not freeze the page.
const start = performance.now();
C.sentence('\n'.repeat(1e5) + '. '.repeat(1e5), 'it');
C.titleCase('\n'.repeat(1e5) + 'a' + '. '.repeat(1e5) + 'a' + ' '.repeat(1e5) + 'a', 'en');
eq(performance.now() - start < 1000, true, 'conversion is too slow');

// Runs app.js on a fake page to check undo and redo.
const els = {}, el = id => els[id] ??= { value: '', dataset: {}, focus() {} };
el('text').value = I18N.it.sample;
const doc = { getElementById: el, querySelectorAll: () => [], documentElement: { lang: 'it', dataset: {} } };
require('vm').runInNewContext(require('fs').readFileSync(`${__dirname}/site/app.js`, 'utf8'), {
  CASES: C, I18N, matchMedia: () => ({}),
  document: doc,
});
const T = el('text'), type = v => { T.value = v; T.oninput(); };
const undo = want => { el('undo').onclick(); eq(T.value, want); };
type('c'); type('ciao');
el('cases').onclick({ target: { closest: () => ({ dataset: { i: 'upper' } }) } });
type('CIAO a'); type('CIAO a tutti');
el('clear').onclick();
undo('CIAO a tutti'); undo('CIAO'); undo('ciao'); undo(I18N.it.sample);
eq(el('undo').disabled, true);
const redo = want => { el('redo').onclick(); eq(T.value, want); };
redo('ciao'); redo('CIAO'); redo('CIAO a tutti'); redo('');
eq(el('redo').disabled, true);
undo('CIAO a tutti'); undo('CIAO'); type('CIAO!');
eq(el('redo').disabled, true, 'new text must drop the redo steps');
undo('CIAO');
const press = (key, more) => { let ours = false; doc.onkeydown({ key, ctrlKey: true, preventDefault() { ours = true; }, ...more }); return ours; };
eq(press('z'), true); eq(T.value, 'ciao');
eq(press('Z', { shiftKey: true }), true); eq(T.value, 'CIAO');
press('z'); eq(press('y'), true); eq(T.value, 'CIAO');
eq(press('z', { ctrlKey: false }), false);
doc.activeElement = T; type('CIAO b');
eq(press('z'), false, 'the browser handles undo while typing');
type('CIAO'); eq(press('z'), true); eq(T.value, 'ciao');

const pages = require('./build.js');
for (const f in pages) eq(require('fs').readFileSync(`${__dirname}/site/${f}`, 'utf8'), pages[f], `${f} is out of date: run node build.js`);
// The security policy in nginx.conf blocks any inline script or style whose hash it does not list.
const conf = require('fs').readFileSync(`${__dirname}/nginx.conf`, 'utf8');
for (const f in pages) for (const [, tag, code] of pages[f].matchAll(/<(script|style)>(.*?)<\/\1>/gs)) {
  const hash = `'sha256-${require('crypto').createHash('sha256').update(code).digest('base64')}'`;
  eq(conf.match(`${tag}-src [^;]*`)?.[0].includes(hash) ?? false, true, `${f}: add ${hash} to ${tag}-src in nginx.conf`);
}
console.log('ok');
