/** Texts that scripts need, in the page's language. Read them when used: changing language replaces them. */
export const pageTexts = <T>(): T => JSON.parse(document.getElementById('texts')!.textContent!);

/** Put on every page by Page.astro. */
export interface CommonTexts {
  copied: string;
  copyFailed: string;
  languageFailed: string;
}
