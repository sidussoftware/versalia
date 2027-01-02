/** Texts that scripts need, in the page's language. Read them when used: changing language replaces them. */
export const pageTexts = <T>(): T => JSON.parse(document.getElementById('texts')!.textContent!);

/** Writes the message of the page and brings it into view: on small screens it is far from the button or menu. */
export const showMessage = (text: string) => {
  const element = document.getElementById('msg')!;
  element.textContent = text;
  if (text) element.scrollIntoView({ block: 'nearest' });
};

/** Put on every page by Page.astro. */
export interface CommonTexts {
  copied: string;
  copyFailed: string;
  languageFailed: string;
  formatFailed: string;
}
