// node build.js: writes one page per language, plus the home page that picks one.
const fs = require('fs'), path = require('path');
const I18N = require('./site/i18n.js');
const langs = Object.keys(I18N);
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const read = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');

// nginx.conf replaces SITE_HOST with the real domain: search engines need full addresses.
const url = l => `https://SITE_HOST/${l ? l + '/' : ''}`;
const alternates = ['', ...langs].map(l => `<link rel="alternate" hreflang="${l || 'x-default'}" href="${url(l)}">`);

const pages = { 'index.html': read('home.html').replace('{{links}}', alternates.join('\n')).replace('{{langs}}', JSON.stringify(langs)) };
for (const lang of langs) {
  const links = [`<link rel="canonical" href="${url(lang)}">`, ...alternates].join('\n');
  pages[`${lang}/index.html`] = read('index.html').replace(/\{\{(\w+)\}\}/g, (m, k) => {
    if (k === 'links') return links;
    if (k === 'lang') return lang;
    if (!(k in I18N[lang])) throw new Error(`Missing ${k} in ${lang}`);
    return esc(I18N[lang][k]);
  });
}

if (require.main === module) for (const f in pages) {
  const out = path.join(__dirname, 'site', f);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, pages[f]);
}
module.exports = pages;
