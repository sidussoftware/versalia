const $ = id => document.getElementById(id), T = $('text'), past = [], future = [];
let last = T.value, typing = false;
let lang = document.documentElement.lang;
const count = (n, key) => `${n.toLocaleString(lang)} ${I18N[lang][key][new Intl.PluralRules(lang).select(n) === 'one' ? 0 : 1]}`;
const press = b => document.querySelectorAll('#cases button').forEach(x => x.setAttribute('aria-pressed', x === b));
const refresh = () => {
  const t = T.value;
  $('stats').textContent = [
    count([...t].length, 'chars'),
    count((t.match(/\S+/g) || []).length, 'words'),
    count(t.split(/[.!?…](?=\s|$)|\n/).filter(s => /[\p{L}\p{N}]/u.test(s)).length, 'sentences'),
    count(t ? t.split('\n').length : 0, 'lines'),
  ].join(', ');
  $('undo').disabled = !past.length;
  $('redo').disabled = !future.length;
  last = t;
};
// Setting .value clears the native undo, so we keep previous versions ourselves.
const set = v => { if (v !== T.value) { past.push(T.value); future.length = 0; T.value = v; typing = false; } $('msg').textContent = ''; refresh(); };

$('cases').onclick = e => {
  const b = e.target.closest('button');
  if (b) { set(CASES[b.dataset.i](T.value, lang)); press(b); }
};
const step = (from, to) => { to.push(T.value); T.value = from.pop(); typing = false; press(); $('msg').textContent = ''; refresh(); };
$('undo').onclick = () => step(past, future);
$('redo').onclick = () => step(future, past);
document.onkeydown = e => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.isComposing) return;
  const key = e.key.toLowerCase(), redo = key === 'z' ? e.shiftKey : key === 'y' && e.ctrlKey;
  if (key !== 'z' && !redo) return;
  // While typing, the browser's own undo is better: it goes back a little at a time.
  if (typing && document.activeElement === T) return;
  const button = $(redo ? 'redo' : 'undo');
  if (!button.disabled) { e.preventDefault(); button.onclick(); }
};
$('clear').onclick = () => { set(''); press(); T.focus(); };
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(T.value); $('msg').textContent = I18N[lang].copied; }
  catch { T.select(); $('msg').textContent = I18N[lang].copyFailed; }
};
const setLang = l => {
  const s = I18N[l];
  if (T.value === I18N[lang].sample) T.value = s.sample;
  lang = $('lang').value = document.documentElement.lang = l;
  document.title = `Versalia: ${s.title}`;
  document.querySelectorAll('[data-i]').forEach(e => e.textContent = s[e.dataset.i]);
  $('lang').ariaLabel = s.language; $('theme').ariaLabel = $('theme').title = s.theme; $('cases').ariaLabel = s.group;
  T.ariaLabel = s.input; T.placeholder = s.placeholder;
  $('msg').textContent = ''; refresh();
};
$('lang').onchange = () => {
  setLang($('lang').value);
  try { localStorage.setItem('lang', lang); } catch {}
  // Changes the address without a reload, which would lose the text and undo. Fails on file://.
  try { history.replaceState(null, '', `../${lang}/`); } catch {}
};
const root = document.documentElement, night = matchMedia('(prefers-color-scheme: dark)');
const syncTheme = () => { $('theme').checked = root.dataset.theme ? root.dataset.theme === 'dark' : night.matches; };
$('theme').onchange = () => {
  root.dataset.theme = $('theme').checked ? 'dark' : 'light';
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
};
night.onchange = syncTheme;
syncTheme();
T.oninput = () => {
  // One undo step for everything typed since the last button press.
  if (!typing) past.push(last);
  typing = true;
  future.length = 0;
  // Everything typed was undone or deleted: the next undo is a button press.
  if (T.value === past.at(-1)) { past.pop(); typing = false; }
  press(); $('msg').textContent = ''; refresh();
};

press();
setLang(lang);
