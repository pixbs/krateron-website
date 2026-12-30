// Makes the pages: each template of `pages` in each language of `words`, into `dist`, beside all of `public`.
//   node scripts/build.mjs     wrangler runs it by itself before it serves, previews or deploys
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ENGLISH, LANGUAGES, locale, root, written } from '../languages.js';

const SITE = 'https://krateron.com', PAGES = ['index', 'privacy', 'imprint', 'support', '404'];
const here = new URL('../', import.meta.url), read = (path) => readFileSync(new URL(path, here), 'utf8');
const url = (name, language) => `${SITE}${root(language)}/${name === 'index' ? '' : name}`;

// The repository is public, so the postal address is a variable at Cloudflare. Elsewhere a mark stands in its place.
const address = process.env.ADDRESS || '(address)';
if (!process.env.ADDRESS && process.env.WORKERS_CI) throw new Error('The build variable ADDRESS is missing');

// What the words leave open in curly brackets.
const mail = (to) => `<a href="mailto:${to}">${to}</a>`;
// Apple's names for some languages.
const APPLE = { 'zh-Hans': 'zh-cn', 'zh-Hant': 'zh-tw' };
const places = (language) => ({
  mail: mail('hey@pixbs.com'),
  authority: mail('mailbox@datenschutz-berlin.de'),
  home: `${root(language)}/`,
  issues: 'https://github.com/pixbs/krateron-strategy/issues',
  apple: `https://www.apple.com/legal/privacy/data/${APPLE[language] ?? written(language).toLowerCase()}/app-store/`,
  google: `https://policies.google.com/privacy?hl=${written(language)}`,
  cloudflare: 'https://www.cloudflare.com/privacypolicy/',
  github: 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement',
});

/** The words of a language: a name, a colon, a blank, the text. */
export function words(language) {
  const lines = read(`words/${language}.txt`).split('\n').filter((line) => line && !line.startsWith('#'));
  return Object.fromEntries(lines.map((line) => line.match(/^([a-z.]+): (.+)$/)?.slice(1) ?? assert(`words/${language}.txt: ${line}`)));
}
const assert = (wrong) => { throw new Error(wrong); };

/** How long the longest piece of a title is: `wide` is too much for the largest letters on a phone, `long` everywhere. */
function size(title) {
  const longest = Math.max(...title.split(/[\s~]/).map((piece) => [...piece].reduce((sum, c) => sum + (c > '\u2e80' ? 1.7 : 1), 0)));
  return longest > 13 ? 'wide long' : longest > 7 ? 'wide' : 'short';
}

function page(name, language) {
  const text = words(language), open = places(language), key = { index: 'home', 404: 'missing' }[name] ?? name;
  const given = {
    address, mail: open.mail, lang: written(language), locale: locale(language), root: root(language), url: url(name, language),
    seen: read(`pages/parts/${name === '404' ? 'unseen' : 'seen'}.html`).trimEnd(),
    // The same page in each language, for search engines and for people.
    alternates: LANGUAGES.map((other) => `<link rel="alternate" hreflang="${other}" href="${url(name, other)}">`)
      .concat(`<link rel="alternate" hreflang="x-default" href="${url(name, ENGLISH)}">`).join('\n'),
    others: LANGUAGES.map((other) => `<a href="${root(other)}/${name === 'index' || name === '404' ? '' : name}" lang="${written(other)}" hreflang="${other}"${
      other === language ? ' aria-current="true"' : ''}>${words(other).language}</a>`).join(''),
  };
  const say = (words) => words
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;').replace(/~/g, '&shy;')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\{([a-z]+)\}/g, (_, place) => open[place] ?? assert(`${language}: nothing for {${place}}`));
  Object.assign(given, { title: say(text[`${key}.title`]), description: say(text[`${key}.description`]), size: size(text[`${key}.name`] ?? '') });
  const fill = (template) => template.replace(/\{\{([a-z/.-]+)\}\}/g, (_, asked) => {
    if (asked.startsWith('parts/')) return fill(read(`pages/${asked}.html`).trimEnd());
    if (asked in given) return fill(given[asked]);
    return say(text[asked] ?? assert(`words/${language}.txt has no ${asked}`));
  });
  const here = `href="${root(language)}/${name}"`;
  return fill(read(`pages/${name}.html`)).replace(`<a ${here}`, `<a ${here} aria-current="page"`);
}

/** Writes the whole site into a folder. */
export function build(dist) {
  rmSync(dist, { recursive: true, force: true });
  cpSync(new URL('public/', here), dist, { recursive: true });
  for (const language of LANGUAGES) {
    mkdirSync(new URL(`.${root(language)}/`, dist), { recursive: true });
    for (const name of PAGES) writeFileSync(new URL(`.${root(language)}/${name}.html`, dist), page(name, language));
  }
  const seen = LANGUAGES.flatMap((language) => PAGES.filter((name) => name !== '404').map((name) => url(name, language)));
  writeFileSync(new URL('sitemap.xml', dist), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...seen, `${SITE}/play/`].map((address) => `<url><loc>${address}</loc></url>`).join('\n')}
</urlset>
`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) build(new URL('dist/', here));
