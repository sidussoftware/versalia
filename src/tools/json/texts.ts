import type { Lang } from '../../shared/languages';

export interface JsonTexts {
  name: string;
  title: string;
  description: string;
  input: string;
  placeholder: string;
  format: string;
  compact: string;
  /** Read by the browser script. */
  script: {
    valid: string;
    /** Contains {line} and {column}. */
    invalid: string;
    incomplete: string;
  };
}

export const JSON_TEXTS: Record<Lang, JsonTexts> = {
  it: {
    name: 'Formatta JSON',
    title: 'Formatta e controlla JSON',
    description:
      "Rendi leggibile un JSON, compattalo o trova l'errore. Numeri, chiavi e testi restano come sono. Gratis, e tutto resta nel tuo browser.",
    input: 'Testo JSON',
    placeholder: 'Incolla qui il JSON',
    format: 'Formatta',
    compact: 'Compatta',
    script: {
      valid: 'JSON valido.',
      invalid: 'JSON non valido: controlla la riga {line}, colonna {column}.',
      incomplete: 'JSON incompleto: manca qualcosa alla fine.',
    },
  },
  en: {
    name: 'Format JSON',
    title: 'Format and check JSON',
    description:
      'Make JSON readable, compact it or find the mistake. Numbers, keys and texts stay as they are. Free, and everything stays in your browser.',
    input: 'JSON text',
    placeholder: 'Paste the JSON here',
    format: 'Format',
    compact: 'Compact',
    script: {
      valid: 'Valid JSON.',
      invalid: 'Invalid JSON: check line {line}, column {column}.',
      incomplete: 'Incomplete JSON: something is missing at the end.',
    },
  },
  es: {
    name: 'Formatear JSON',
    title: 'Formatear y comprobar JSON',
    description:
      'Haz legible un JSON, compáctalo o encuentra el error. Números, claves y textos quedan como están. Gratis, y todo se queda en tu navegador.',
    input: 'Texto JSON',
    placeholder: 'Pega aquí el JSON',
    format: 'Formatear',
    compact: 'Compactar',
    script: {
      valid: 'JSON válido.',
      invalid: 'JSON no válido: revisa la línea {line}, columna {column}.',
      incomplete: 'JSON incompleto: falta algo al final.',
    },
  },
  fr: {
    name: 'Formater du JSON',
    title: 'Formater et vérifier du JSON',
    description:
      "Rendez un JSON lisible, compactez-le ou trouvez l'erreur. Nombres, clés et textes restent tels quels. Gratuit, et tout reste dans votre navigateur.",
    input: 'Texte JSON',
    placeholder: 'Collez le JSON ici',
    format: 'Formater',
    compact: 'Compacter',
    script: {
      valid: 'JSON valide.',
      invalid: 'JSON non valide : vérifiez la ligne {line}, colonne {column}.',
      incomplete: 'JSON incomplet : il manque quelque chose à la fin.',
    },
  },
  de: {
    name: 'JSON formatieren',
    title: 'JSON formatieren und prüfen',
    description:
      'Mach JSON lesbar, komprimiere es oder finde den Fehler. Zahlen, Schlüssel und Texte bleiben, wie sie sind. Kostenlos, und alles bleibt in deinem Browser.',
    input: 'JSON-Text',
    placeholder: 'JSON hier einfügen',
    format: 'Formatieren',
    compact: 'Komprimieren',
    script: {
      valid: 'Gültiges JSON.',
      invalid: 'Ungültiges JSON: Prüfe Zeile {line}, Spalte {column}.',
      incomplete: 'Unvollständiges JSON: Am Ende fehlt etwas.',
    },
  },
};
