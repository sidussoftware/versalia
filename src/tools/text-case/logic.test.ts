import { expect, it } from 'vitest';
import { CASE_IDS, convert } from './logic';

it('starts every sentence with a capital', () => {
  expect(convert('sentence', 'CIAO MONDO. come STAI? «bene»\nè tardi, 3.5 km. 3 mele', 'it')).toBe(
    'Ciao mondo. Come stai? «Bene»\nÈ tardi, 3.5 km. 3 mele',
  );
});

it('keeps the English pronoun "I" capital in sentences', () => {
  expect(convert('sentence', "YES, I'M IN, i.e., HERE. so am I.", 'en')).toBe("Yes, I'm in, i.e., here. So am I.");
});

it('changes all the letters to lower or upper case', () => {
  expect(convert('lower', 'PERCHÉ NO', 'it')).toBe('perché no');
  expect(convert('upper', 'perché no', 'it')).toBe('PERCHÉ NO');
});

it('capitalizes every word', () => {
  expect(convert('capitalized', "l'amico della città, un po' DON'T", 'it')).toBe("L'Amico Della Città, Un Po' Don't");
});

it('alternates letters and skips the spaces', () => {
  expect(convert('alternating', 'ciao mondo', 'it')).toBe('cIaO mOnDo');
});

it('inverts the case', () => {
  expect(convert('inverse', 'Ciao MONDO è 1', 'it')).toBe('cIAO mondo È 1');
});

it.each([
  ['it', "la storia dell'arte e l’amico di roma: il ritorno", "La Storia dell'Arte e l’Amico di Roma: Il Ritorno"],
  ['it', "d'un amico e d'un cane", "D'un Amico e d'un Cane"],
  ['it', 'la mia e-mail', 'La Mia E-Mail'],
  ['it', "vedi 'l'amico' di roma", "Vedi 'l'Amico' di Roma"],
  ['it', 'casa          di roma', 'Casa          di Roma'],
  ['en', "the lord of the rings: what it's for", "The Lord of the Rings: What It's For"],
  ['en', 'the end          of it', 'The End          of It'],
  ['es', '¿la casa de los espíritus?', '¿La Casa de los Espíritus?'],
  ['fr', "l'école des femmes, aujourd'hui qu'elle", "L'École des Femmes, Aujourd'hui Qu'Elle"],
  ['fr', 'arc-en-ciel', 'Arc-en-Ciel'],
  ['de', 'die leiden des jungen werther', 'Die Leiden des Jungen Werther'],
] as const)('keeps small words lower case in titles (%s): %s', (lang, text, title) => {
  expect(convert('titleCase', text, lang)).toBe(title);
});

it.each(CASE_IDS)('leaves an empty text empty: %s', (id) => {
  expect(convert(id, '', 'it')).toBe('');
});

it('stays fast on long runs of punctuation, spaces and blank lines', () => {
  const start = performance.now();
  convert('sentence', '\n'.repeat(1e5) + '. '.repeat(1e5), 'it');
  convert('titleCase', '\n'.repeat(1e5) + 'a' + '. '.repeat(1e5) + 'a' + ' '.repeat(1e5) + 'a', 'en');
  expect(performance.now() - start).toBeLessThan(1000);
});
