const root = document.documentElement;
const box = document.querySelector<HTMLInputElement>('#theme')!;
const night = matchMedia('(prefers-color-scheme: dark)');

const sync = () => {
  box.checked = root.dataset.theme ? root.dataset.theme === 'dark' : night.matches;
};

box.onchange = () => {
  root.dataset.theme = box.checked ? 'dark' : 'light';
  try {
    localStorage.setItem('theme', root.dataset.theme);
  } catch {
    // Storage is blocked: the choice lasts until the page closes.
  }
};
night.onchange = sync;
sync();
