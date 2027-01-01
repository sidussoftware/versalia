import type { Lang } from '../../shared/languages';

// Words that stay lower case in titles.
const SMALL_WORDS: Record<Lang, string> = {
  it: 'il lo la i gli le un uno una di a da in con su per tra fra e ed o od ma del dello della dei degli delle al allo alla ai agli alle dal dallo dalla dai dagli dalle nel nello nella nei negli nelle sul sullo sulla sui sugli sulle col coi l d dell all dall nell sull',
  en: 'a an the and but or nor for as at by in of on to from with via vs',
  es: 'el la los las un una unos unas de del a al en con por para sin sobre entre y e o u ni',
  fr: 'le la les un une des de du à au aux en dans par pour sur sous avec sans et ou ni l d',
  de: 'der die das den dem des ein eine einen einem einer eines und oder in im an am auf aus bei mit nach von vom zu zum zur für über unter',
};
// Elided prefixes: a new word starts after the apostrophe ("L'Amico", but "Don't").
const ELIDED = new Set(
  'l d dell all dall nell sull un c s m t v n quest quell sant bell com dov cos quant tutt mezz senz anch j qu jusqu lorsqu puisqu quoiqu'.split(
    ' ',
  ),
);

const cap = (w: string) => w.replace(/^./u, (c) => c.toUpperCase());

// smallWords: words to keep lower case, for titles only.
const words = (text: string, smallWords?: Set<string>, lang?: Lang) => {
  let prev = 0;
  return text
    .toLowerCase()
    .replace(
      /([\p{L}\p{M}\p{N}]+)(?:(['’])([\p{L}\p{M}\p{N}'’]+))?/gu,
      (w: string, a: string, sep: string | undefined, b: string, i: number, s: string) => {
        // Looks at the gap before this word. The x stops ^ from matching after the first word.
        const start = /(^|[.!?:\n])([^\S\n]|["'«“‘„(¿¡])*$/.test((prev ? 'x' : '') + s.slice(prev, i));
        prev = i + w.length;
        // In English the last word of a title is capitalized too.
        const after = /["'”’)]*\s*($|[.!?:\n])/y;
        after.lastIndex = prev;
        const end = lang === 'en' && after.test(s);
        // "E-Mail", but "Arc-en-Ciel".
        const compound = s[prev] === '-' && s[i - 1] !== '-';
        const small = (x: string) => smallWords?.has(x);
        if (sep && ELIDED.has(a)) return (small(a) && !start ? a : cap(a)) + sep + (small(b) ? b : cap(b));
        return small(w) && !start && !end && !compound ? w : cap(w);
      },
    );
};

const CASES = {
  sentence: (t: string, lang: Lang) => {
    t = t.toLowerCase();
    if (lang === 'en') t = t.replace(/(?<![\p{L}\p{N}.])i(?![\p{L}\p{N}]|\.\p{L})/gu, 'I');
    let start = true;
    return t.replace(/([\p{L}\p{N}]+)|[.!?]["'”’»)\]]*(?=\s)|\n/gu, (m: string, word: string | undefined) => {
      const up = start && word;
      start = !word;
      return up ? cap(m) : m;
    });
  },
  lower: (t: string) => t.toLowerCase(),
  upper: (t: string) => t.toUpperCase(),
  capitalized: (t: string) => words(t),
  titleCase: (t: string, lang: Lang) => words(t, new Set(SMALL_WORDS[lang].split(' ')), lang),
  alternating: (t: string) => {
    let n = 0;
    return t.replace(/\p{L}/gu, (c) => (n++ % 2 ? c.toUpperCase() : c.toLowerCase()));
  },
  inverse: (t: string) => t.replace(/\p{L}/gu, (c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase())),
};

export type CaseId = keyof typeof CASES;
export const CASE_IDS = Object.keys(CASES) as CaseId[];
export const convert = (id: CaseId, text: string, lang: Lang): string => CASES[id](text, lang);
