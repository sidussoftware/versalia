// Parole che nei titoli restano minuscole.
const SMALL = {
  it: 'il lo la i gli le un uno una di a da in con su per tra fra e ed o od ma del dello della dei degli delle al allo alla ai agli alle dal dallo dalla dai dagli dalle nel nello nella nei negli nelle sul sullo sulla sui sugli sulle col coi l d dell all dall nell sull',
  en: 'a an the and but or nor for as at by in of on to from with via vs',
  es: 'el la los las un una unos unas de del a al en con por para sin sobre entre y e o u ni',
  fr: 'le la les un une des de du à au aux en dans par pour sur sous avec sans et ou ni l d',
  de: 'der die das den dem des ein eine einen einem einer eines und oder in im an am auf aus bei mit nach von vom zu zum zur für über unter',
};
for (const l in SMALL) SMALL[l] = new Set(SMALL[l].split(' '));
// Prefissi elisi: dopo l'apostrofo inizia una nuova parola ("L'Amico", ma "Don't").
const ELIDED = new Set('l d dell all dall nell sull un c s m t v n quest quell sant bell com dov cos quant tutt mezz senz anch j qu jusqu lorsqu puisqu quoiqu'.split(' '));

const cap = w => w.replace(/^./u, c => c.toUpperCase());

// smallWords: parole da lasciare minuscole, se è un titolo.
const words = (text, smallWords, lang) => text.toLowerCase().replace(
  /([\p{L}\p{M}\p{N}]+)(?:(['’])([\p{L}\p{M}\p{N}'’]+))?/gu,
  (w, a, sep, b, i, s) => {
    const start = /(^|[.!?:\n])[\s"'«“‘„(¿¡]*$/.test(s.slice(Math.max(0, i - 8), i));
    // In inglese anche l'ultima parola del titolo è maiuscola.
    const end = lang === 'en' && /^["'”’)]*\s*($|[.!?:\n])/.test(s.slice(i + w.length, i + w.length + 8));
    const small = x => smallWords?.has(x);
    if (sep && ELIDED.has(a)) return (small(a) && !start ? a : cap(a)) + sep + (small(b) ? b : cap(b));
    return small(w) && !start && !end ? w : cap(w);
  });

const CASES = {
  sentence: (t, lang) => (lang === 'en' ? t.toLowerCase().replace(/(?<![\p{L}\p{N}.])i(?![\p{L}\p{N}]|\.\p{L})/gu, 'I') : t.toLowerCase()).replace(/(^|[.!?]["'”’»)\]]*\s|\n)([^\p{L}\p{N}]*)(\p{L})/gu, (_, a, b, c) => a + b + c.toUpperCase()),
  lower: t => t.toLowerCase(),
  upper: t => t.toUpperCase(),
  capitalized: t => words(t),
  title: (t, lang) => words(t, SMALL[lang], lang),
  alternating: t => { let n = 0; return t.replace(/\p{L}/gu, c => n++ % 2 ? c.toUpperCase() : c.toLowerCase()); },
  inverse: t => t.replace(/\p{L}/gu, c => c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()),
};

if (typeof module !== 'undefined') module.exports = CASES;
