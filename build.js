// node build.js: writes one page per language, plus the home page that picks one.
const fs = require('fs'), path = require('path');
const I18N = require('./site/i18n.js');
const langs = Object.keys(I18N);
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const fill = (file, vars) => fs.readFileSync(path.join(__dirname, 'src', file), 'utf8').replace(/\{\{(\w+)\}\}/g, (m, k) => {
  if (!(k in vars)) throw new Error(`Missing ${k} in ${file}`);
  return vars[k];
});

// nginx.conf replaces SITE_HOST with the real domain: search engines need full addresses.
const url = l => `https://SITE_HOST/${l ? l + '/' : ''}`;
const links = ['', ...langs].map(l => `<link rel="alternate" hreflang="${l || 'x-default'}" href="${url(l)}">`).join('\n');
const options = langs.map(l => `<option value="${l}" lang="${l}">${I18N[l].name}</option>`).join('\n');
const nav = langs.map(l => `<a href="${l}/" lang="${l}">${I18N[l].name}</a>`).join('<br>\n');

const pages = { 'index.html': fill('home.html', { links, nav, langs: JSON.stringify(langs) }) };
for (const lang of langs) {
  const text = Object.fromEntries(Object.entries(I18N[lang]).map(([k, v]) => [k, esc(v)]));
  pages[`${lang}/index.html`] = fill('index.html', { ...text, lang, options, links: `<link rel="canonical" href="${url(lang)}">\n${links}` });
}

if (require.main === module) for (const f in pages) {
  const out = path.join(__dirname, 'site', f);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, pages[f]);
}
module.exports = pages;
