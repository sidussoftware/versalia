import type { Lang } from '../../shared/languages';
import type { CaseId } from './logic';

/** One and many: "1 word", "2 words". */
export type Count = [one: string, other: string];

export interface TextCaseTexts {
  name: string;
  title: string;
  description: string;
  group: string;
  input: string;
  placeholder: string;
  sample: string;
  cases: Record<CaseId, string>;
  /** Read by the browser script. */
  script: Record<'chars' | 'words' | 'sentences' | 'lines', Count>;
}

export const TEXT_CASE: Record<Lang, TextCaseTexts> = {
  it: {
    name: 'Maiuscole e minuscole',
    title: 'Cambia maiuscole e minuscole',
    description:
      'Converti online un testo in maiuscolo, minuscolo, formato frase, titolo e altro. Gratis, e il testo resta nel tuo browser.',
    group: 'Formato del testo',
    input: 'Testo da convertire',
    placeholder: 'Scrivi o incolla qui il testo',
    sample: 'questo è un testo di esempio. SOSTITUISCILO con il tuo, poi scegli un formato qui sopra!',
    cases: {
      sentence: 'Formato frase',
      lower: 'minuscolo',
      upper: 'MAIUSCOLO',
      capitalized: 'Iniziali Maiuscole',
      titleCase: 'Titolo di un Libro',
      alternating: 'aLtErNaTo',
      inverse: 'iNVERSO',
    },
    script: {
      chars: ['carattere', 'caratteri'],
      words: ['parola', 'parole'],
      sentences: ['frase', 'frasi'],
      lines: ['riga', 'righe'],
    },
  },
  en: {
    name: 'Text case',
    title: 'Change text case',
    description:
      'Convert text online to upper case, lower case, sentence case, title case and more. Free, and your text stays in your browser.',
    group: 'Text format',
    input: 'Text to convert',
    placeholder: 'Type or paste your text here',
    sample: 'this is a sample text. REPLACE IT with your own, then choose a format above!',
    cases: {
      sentence: 'Sentence case',
      lower: 'lower case',
      upper: 'UPPER CASE',
      capitalized: 'Capitalized Case',
      titleCase: 'Title of a Book',
      alternating: 'aLtErNaTiNg',
      inverse: 'iNVERSE',
    },
    script: {
      chars: ['character', 'characters'],
      words: ['word', 'words'],
      sentences: ['sentence', 'sentences'],
      lines: ['line', 'lines'],
    },
  },
  es: {
    name: 'Mayúsculas y minúsculas',
    title: 'Cambiar mayúsculas y minúsculas',
    description:
      'Convierte texto en línea a mayúsculas, minúsculas, tipo oración, título y más. Gratis, y el texto no sale de tu navegador.',
    group: 'Formato del texto',
    input: 'Texto para convertir',
    placeholder: 'Escribe o pega aquí el texto',
    sample: 'este es un texto de ejemplo. SUSTITÚYELO por el tuyo y elige un formato arriba.',
    cases: {
      sentence: 'Tipo oración',
      lower: 'minúsculas',
      upper: 'MAYÚSCULAS',
      capitalized: 'Iniciales Mayúsculas',
      titleCase: 'Título de un Libro',
      alternating: 'aLtErNaDo',
      inverse: 'iNVERSO',
    },
    script: {
      chars: ['carácter', 'caracteres'],
      words: ['palabra', 'palabras'],
      sentences: ['frase', 'frases'],
      lines: ['línea', 'líneas'],
    },
  },
  fr: {
    name: 'Majuscules et minuscules',
    title: 'Changer majuscules et minuscules',
    description:
      'Convertissez un texte en ligne en majuscules, minuscules, format phrase, titre et plus. Gratuit, et le texte reste dans votre navigateur.',
    group: 'Format du texte',
    input: 'Texte à convertir',
    placeholder: 'Saisissez ou collez votre texte ici',
    sample: 'ceci est un exemple de texte. REMPLACEZ-LE par le vôtre, puis choisissez un format ci-dessus.',
    cases: {
      sentence: 'Format phrase',
      lower: 'minuscules',
      upper: 'MAJUSCULES',
      capitalized: 'Initiales Majuscules',
      titleCase: "Titre d'un Livre",
      alternating: 'aLtErNé',
      inverse: 'iNVERSÉ',
    },
    script: {
      chars: ['caractère', 'caractères'],
      words: ['mot', 'mots'],
      sentences: ['phrase', 'phrases'],
      lines: ['ligne', 'lignes'],
    },
  },
  de: {
    name: 'Groß- und Kleinschreibung',
    title: 'Groß- und Kleinschreibung ändern',
    description:
      'Text online in Großbuchstaben, Kleinbuchstaben, Satz- oder Titelschreibweise umwandeln. Kostenlos, und der Text bleibt in deinem Browser.',
    group: 'Textformat',
    input: 'Umzuwandelnder Text',
    placeholder: 'Text hier eingeben oder einfügen',
    sample: 'dies ist ein beispieltext. ERSETZE IHN durch deinen eigenen und wähle oben ein format!',
    cases: {
      sentence: 'Satzanfang groß',
      lower: 'klein',
      upper: 'GROSS',
      capitalized: 'Wortanfänge Groß',
      titleCase: 'Titel eines Buches',
      alternating: 'aBwEcHsElNd',
      inverse: 'uMGEKEHRT',
    },
    script: {
      chars: ['Zeichen', 'Zeichen'],
      words: ['Wort', 'Wörter'],
      sentences: ['Satz', 'Sätze'],
      lines: ['Zeile', 'Zeilen'],
    },
  },
};
