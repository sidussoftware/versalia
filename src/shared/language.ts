import type { Lang } from './languages';
import { pageTexts, type CommonTexts } from './page-texts';

const ATTRIBUTES = ['aria-label', 'title', 'placeholder', 'href', 'content'];
const translated = (page: Document) => [...page.querySelectorAll('[data-t]')];
// Script names change with their content, and so do the buttons and texts the scripts expect.
const version = (page: Document) =>
  [...page.querySelectorAll('[data-t], script[src]')].map((e) => e.tagName + e.id + e.getAttribute('src')).join();

// Changes language without loading a new page, which would lose the texts and their history: fetches
// the same page in the new language, copies what is marked with data-t and sends the "translated" event.
const root = document.documentElement;
const select = document.querySelector<HTMLSelectElement>('#lang')!;
const say = (text: string) => {
  document.getElementById('msg')!.textContent = text;
};
let latest = 0;

// Some browsers restore the previous choice when the page is reloaded.
select.value = root.lang;

select.onchange = async () => {
  const lang = select.value as Lang;
  const turn = ++latest;
  const path = location.pathname.replace(/^\/[^/]+/, `/${lang}`);
  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    if (turn !== latest) return;
    const from = translated(page);
    const to = translated(document);
    // The site was updated while this page was open: do not mix the two versions.
    if (version(page) !== version(document)) throw new Error(`${path}: different page`);
    to.forEach((element, i) => {
      if (!element.childElementCount) element.textContent = from[i].textContent;
      for (const name of ATTRIBUTES) {
        const value = from[i].getAttribute(name);
        if (value !== null) element.setAttribute(name, value);
      }
    });
  } catch {
    if (turn !== latest) return;
    select.value = root.lang;
    say(pageTexts<CommonTexts>().languageFailed);
    return;
  }
  root.lang = lang;
  history.replaceState(null, '', path);
  try {
    localStorage.setItem('lang', lang);
  } catch {
    // Storage is blocked: the choice stays in the address only.
  }
  say('');
  document.dispatchEvent(new Event('translated'));
};
