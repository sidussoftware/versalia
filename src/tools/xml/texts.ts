import type { Lang } from '../../shared/languages';

export interface XmlTexts {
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
    invalidNowhere: string;
  };
}

export const XML_TEXTS: Record<Lang, XmlTexts> = {
  it: {
    name: 'Formatta XML',
    title: 'Formatta e controlla XML',
    description:
      "Rendi leggibile un XML, compattalo o trova l'errore. Cambiano solo gli spazi tra i tag. Gratis, e tutto resta nel tuo browser.",
    input: 'Testo XML',
    placeholder: "Incolla qui l'XML",
    script: {
      valid: 'XML ben formato.',
      invalid: "C'è un errore nell'XML, vicino a riga {line}, colonna {column}.",
      invalidNowhere: "C'è un errore nell'XML.",
    },
  },
  en: {
    name: 'Format XML',
    title: 'Format and check XML',
    description:
      'Make XML readable, compact it or find the mistake. Only the spaces between tags change. Free, and everything stays in your browser.',
    input: 'XML text',
    placeholder: 'Paste the XML here',
    script: {
      valid: 'Well-formed XML.',
      invalid: 'There is a mistake in the XML, near line {line}, column {column}.',
      invalidNowhere: 'There is a mistake in the XML.',
    },
  },
  es: {
    name: 'Formatear XML',
    title: 'Formatear y comprobar XML',
    description:
      'Haz legible un XML, compáctalo o encuentra el error. Solo cambian los espacios entre etiquetas. Gratis, y todo se queda en tu navegador.',
    input: 'Texto XML',
    placeholder: 'Pega aquí el XML',
    script: {
      valid: 'XML bien formado.',
      invalid: 'Hay un error en el XML, cerca de la línea {line}, columna {column}.',
      invalidNowhere: 'Hay un error en el XML.',
    },
  },
  fr: {
    name: 'Formater du XML',
    title: 'Formater et vérifier du XML',
    description:
      "Rendez un XML lisible, compactez-le ou trouvez l'erreur. Seuls les espaces entre les balises changent. Gratuit, et tout reste dans votre navigateur.",
    input: 'Texte XML',
    placeholder: 'Collez le XML ici',
    script: {
      valid: 'XML bien formé.',
      invalid: 'Il y a une erreur dans le XML, vers la ligne {line}, colonne {column}.',
      invalidNowhere: 'Il y a une erreur dans le XML.',
    },
  },
  de: {
    name: 'XML formatieren',
    title: 'XML formatieren und prüfen',
    description:
      'Mach XML lesbar, komprimiere es oder finde den Fehler. Nur die Leerzeichen zwischen den Tags ändern sich. Kostenlos, und alles bleibt in deinem Browser.',
    input: 'XML-Text',
    placeholder: 'XML hier einfügen',
    script: {
      valid: 'Wohlgeformtes XML.',
      invalid: 'Das XML enthält einen Fehler, etwa in Zeile {line}, Spalte {column}.',
      invalidNowhere: 'Das XML enthält einen Fehler.',
    },
  },
};
