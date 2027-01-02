import type { Lang } from '../../shared/languages';

export interface TomlTexts {
  name: string;
  title: string;
  description: string;
  input: string;
  placeholder: string;
  /** Read by the browser script. */
  script: {
    valid: string;
    /** Contains {line} and {column}. */
    invalid: string;
    incomplete: string;
    tooLong: string;
  };
}

export const TOML_TEXTS: Record<Lang, TomlTexts> = {
  it: {
    name: 'Formatta TOML',
    title: 'Formatta e controlla TOML',
    description:
      "Metti in ordine un TOML o trova l'errore. Valori e commenti restano come sono. Gratis, e tutto resta nel tuo browser.",
    input: 'Testo TOML',
    placeholder: 'Incolla qui il TOML',
    script: {
      valid: 'TOML valido.',
      invalid: 'TOML non valido: controlla la riga {line}, colonna {column}.',
      incomplete: 'TOML incompleto: manca qualcosa alla fine.',
      tooLong: 'Un valore è troppo lungo per essere controllato.',
    },
  },
  en: {
    name: 'Format TOML',
    title: 'Format and check TOML',
    description:
      'Tidy up TOML or find the mistake. Values and comments stay as they are. Free, and everything stays in your browser.',
    input: 'TOML text',
    placeholder: 'Paste the TOML here',
    script: {
      valid: 'Valid TOML.',
      invalid: 'Invalid TOML: check line {line}, column {column}.',
      incomplete: 'Incomplete TOML: something is missing at the end.',
      tooLong: 'One value is too long to check.',
    },
  },
  es: {
    name: 'Formatear TOML',
    title: 'Formatear y comprobar TOML',
    description:
      'Ordena un TOML o encuentra el error. Valores y comentarios quedan como están. Gratis, y todo se queda en tu navegador.',
    input: 'Texto TOML',
    placeholder: 'Pega aquí el TOML',
    script: {
      valid: 'TOML válido.',
      invalid: 'TOML no válido: revisa la línea {line}, columna {column}.',
      incomplete: 'TOML incompleto: falta algo al final.',
      tooLong: 'Un valor es demasiado largo para comprobarlo.',
    },
  },
  fr: {
    name: 'Formater du TOML',
    title: 'Formater et vérifier du TOML',
    description:
      "Mettez un TOML en ordre ou trouvez l'erreur. Valeurs et commentaires restent tels quels. Gratuit, et tout reste dans votre navigateur.",
    input: 'Texte TOML',
    placeholder: 'Collez le TOML ici',
    script: {
      valid: 'TOML valide.',
      invalid: 'TOML non valide : vérifiez la ligne {line}, colonne {column}.',
      incomplete: 'TOML incomplet : il manque quelque chose à la fin.',
      tooLong: 'Une valeur est trop longue pour être vérifiée.',
    },
  },
  de: {
    name: 'TOML formatieren',
    title: 'TOML formatieren und prüfen',
    description:
      'Bring TOML in Ordnung oder finde den Fehler. Werte und Kommentare bleiben, wie sie sind. Kostenlos, und alles bleibt in deinem Browser.',
    input: 'TOML-Text',
    placeholder: 'TOML hier einfügen',
    script: {
      valid: 'Gültiges TOML.',
      invalid: 'Ungültiges TOML: Prüfe Zeile {line}, Spalte {column}.',
      incomplete: 'Unvollständiges TOML: Am Ende fehlt etwas.',
      tooLong: 'Ein Wert ist zu lang, um ihn zu prüfen.',
    },
  },
};
