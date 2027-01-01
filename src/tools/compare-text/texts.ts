import type { Lang } from '../../shared/languages';

export interface CompareTextTexts {
  name: string;
  title: string;
  description: string;
  before: string;
  after: string;
  placeholder: string;
  /** Read by the browser script. */
  script: {
    same: string;
    tooDifferent: string;
    /** Contains {added} and {removed}. */
    summary: string;
    /** Contains {n}. */
    unfold: string;
    /** For screen readers, before each changed line. */
    added: string;
    removed: string;
  };
}

export const COMPARE_TEXT: Record<Lang, CompareTextTexts> = {
  it: {
    name: 'Confronta testi',
    title: 'Confronta due testi',
    description:
      'Trova le differenze tra due testi, riga per riga e parola per parola. Gratis, e i testi restano nel tuo browser.',
    before: 'Prima',
    after: 'Dopo',
    placeholder: 'Incolla qui il testo',
    script: {
      same: 'I testi sono uguali.',
      tooDifferent: 'I testi sono troppo diversi per confrontarli.',
      summary: 'Righe aggiunte: {added}. Righe tolte: {removed}.',
      unfold: 'Mostra {n} righe uguali',
      added: 'aggiunta',
      removed: 'tolta',
    },
  },
  en: {
    name: 'Compare texts',
    title: 'Compare two texts',
    description:
      'Find the differences between two texts, line by line and word by word. Free, and your texts stay in your browser.',
    before: 'Before',
    after: 'After',
    placeholder: 'Paste the text here',
    script: {
      same: 'The texts are the same.',
      tooDifferent: 'The texts are too different to compare.',
      summary: 'Lines added: {added}. Lines removed: {removed}.',
      unfold: 'Show {n} unchanged lines',
      added: 'added',
      removed: 'removed',
    },
  },
  es: {
    name: 'Comparar textos',
    title: 'Comparar dos textos',
    description:
      'Encuentra las diferencias entre dos textos, línea por línea y palabra por palabra. Gratis, y los textos no salen de tu navegador.',
    before: 'Antes',
    after: 'Después',
    placeholder: 'Pega aquí el texto',
    script: {
      same: 'Los textos son iguales.',
      tooDifferent: 'Los textos son demasiado diferentes para compararlos.',
      summary: 'Líneas añadidas: {added}. Líneas eliminadas: {removed}.',
      unfold: 'Mostrar {n} líneas iguales',
      added: 'añadida',
      removed: 'eliminada',
    },
  },
  fr: {
    name: 'Comparer des textes',
    title: 'Comparer deux textes',
    description:
      'Trouvez les différences entre deux textes, ligne par ligne et mot par mot. Gratuit, et vos textes restent dans votre navigateur.',
    before: 'Avant',
    after: 'Après',
    placeholder: 'Collez le texte ici',
    script: {
      same: 'Les textes sont identiques.',
      tooDifferent: 'Les textes sont trop différents pour être comparés.',
      summary: 'Lignes ajoutées : {added}. Lignes supprimées : {removed}.',
      unfold: 'Afficher {n} lignes identiques',
      added: 'ajoutée',
      removed: 'supprimée',
    },
  },
  de: {
    name: 'Texte vergleichen',
    title: 'Zwei Texte vergleichen',
    description:
      'Finde die Unterschiede zwischen zwei Texten, Zeile für Zeile und Wort für Wort. Kostenlos, und deine Texte bleiben im Browser.',
    before: 'Vorher',
    after: 'Nachher',
    placeholder: 'Text hier einfügen',
    script: {
      same: 'Die Texte sind gleich.',
      tooDifferent: 'Die Texte sind zu unterschiedlich für einen Vergleich.',
      summary: 'Zeilen hinzugefügt: {added}. Zeilen entfernt: {removed}.',
      unfold: '{n} gleiche Zeilen anzeigen',
      added: 'hinzugefügt',
      removed: 'entfernt',
    },
  },
};
