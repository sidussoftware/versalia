// node test.js
const { strictEqual: eq } = require('assert');
const C = require('./site/case.js');
const I18N = require('./site/i18n.js');
eq(C.sentence('CIAO MONDO. come STAI? «bene»\nè tardi, 3.5 km. 3 mele'), 'Ciao mondo. Come stai? «Bene»\nÈ tardi, 3.5 km. 3 mele');
eq(C.lower('PERCHÉ NO'), 'perché no');
eq(C.upper('perché no'), 'PERCHÉ NO');
eq(C.capitalized("l'amico della città, un po' DON'T"), "L'Amico Della Città, Un Po' Don't");
eq(C.title("la storia dell'arte e l’amico di roma: il ritorno", 'it'), "La Storia dell'Arte e l’Amico di Roma: Il Ritorno");
eq(C.alternating('ciao mondo'), 'cIaO mOnDo');
eq(C.inverse('Ciao MONDO è 1'), 'cIAO mondo È 1');
eq(C.title("d'un amico e d'un cane", 'it'), "D'un Amico e d'un Cane");
eq(C.title("the lord of the rings: what it's for", 'en'), "The Lord of the Rings: What It's For");
eq(C.title('¿la casa de los espíritus?', 'es'), '¿La Casa de los Espíritus?');
eq(C.title("l'école des femmes, aujourd'hui qu'elle", 'fr'), "L'École des Femmes, Aujourd'hui Qu'Elle");
eq(C.title('die leiden des jungen werther', 'de'), 'Die Leiden des Jungen Werther');
eq(C.sentence("YES, I'M IN, i.e., HERE. so am I.", 'en'), "Yes, I'm in, i.e., here. So am I.");
for (const l in I18N) {
  eq(Object.keys(I18N[l]).join(), Object.keys(I18N.it).join(), l);
  eq(C.title(I18N[l].titleCase, l), I18N[l].titleCase);
}
for (const f of Object.values(C)) eq(f('', 'it'), '');
const pages = require('./build.js');
for (const f in pages) eq(require('fs').readFileSync(`${__dirname}/site/${f}`, 'utf8'), pages[f], `${f} is out of date: run node build.js`);
console.log('ok');
