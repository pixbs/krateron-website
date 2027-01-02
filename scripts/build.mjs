// Makes the pages: each template of `today` in each language of `words`, into `dist`, beside all of `public`.
//   node scripts/build.mjs     wrangler runs it by itself before it serves, previews or deploys
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ENGLISH, LANGUAGES, locale, PAGES, root, written } from '../languages.js';

const SITE = 'https://krateron.com', FILES = ['index', 'privacy', 'imprint', 'support', '404'];
const here = new URL('../', import.meta.url), read = (path) => readFileSync(new URL(path, here), 'utf8');
const path = (name) => `/${name.replace('index', '')}`;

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
  android: 'https://play.google.com/apps/testing/co.dimm.krateron',
  apple: `https://www.apple.com/legal/privacy/data/${APPLE[language] ?? written(language).toLowerCase()}/app-store/`,
  center: `https://www.apple.com/legal/privacy/data/${APPLE[language] ?? written(language).toLowerCase()}/game-center/`,
  policy: 'https://www.apple.com/legal/privacy/',
  delete: `https://support.google.com/googleplay/answer/9130646?hl=${written(language)}`,
  google: `https://policies.google.com/privacy?hl=${written(language)}`,
  cloudflare: 'https://www.cloudflare.com/privacypolicy/',
  licence: 'https://github.com/pixbs/krateron-website/blob/main/LICENSE-LETTERS',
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
    address, mail: open.mail, lang: written(language), locale: locale(language), root: root(language), url: SITE + root(language) + path(name),
    seen: read(`today/parts/${name === '404' ? 'unseen' : 'seen'}.html`).trimEnd(),
    // The same page in each language, for search engines, for shared links and for people. The address without a language
    // is for all who speak none of them.
    alternates: [...LANGUAGES.map((other) => [other, SITE + root(other) + path(name)]), ['x-default', SITE + path(name)]]
      .map(([tag, to]) => `<link rel="alternate" hreflang="${tag}" href="${to}">`).join('\n'),
    locales: LANGUAGES.filter((other) => other !== language)
      .map((other) => `<meta property="og:locale:alternate" content="${locale(other)}">`).join('\n'),
    others: LANGUAGES.map((other) => `<a href="${root(other)}${name === '404' ? '/' : path(name)}" lang="${written(other)}" hreflang="${other}"${
      other === language ? ' aria-current="true"' : ''}>${words(other).language}</a>`).join(''),
  };
  const say = (words) => words
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
    // Where a word may break: with a hyphen, but in the scripts without blanks only there, and with none.
    .replace(...(/^(ja|zh)/.test(language) ? [/^.*~.*$/, (line) => `<span class="whole">${line.replaceAll('~', '<wbr>')}</span>`] : [/~/g, '&shy;']))
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\{([a-z]+)\}/g, (_, place) => open[place] ?? assert(`${language}: nothing for {${place}}`));
  Object.assign(given, { title: say(text[`${key}.title`]), description: say(text[`${key}.description`]), size: size(text[`${key}.name`] ?? '') });
  const fill = (template) => template.replace(/\{\{([a-z/.-]+)\}\}/g, (_, asked) => {
    if (asked.startsWith('parts/')) return fill(read(`today/${asked}.html`).trimEnd());
    if (asked in given) return fill(given[asked]);
    return say(text[asked] ?? assert(`words/${language}.txt has no ${asked}`));
  });
  const here = `href="${root(language)}/${name}"`;
  return fill(read(`today/${name}.html`)).replace(`<a ${here}`, `<a ${here} aria-current="page"`);
}

/** Writes the whole site into a folder. */
export function build(dist) {
  rmSync(dist, { recursive: true, force: true });
  cpSync(new URL('public/', here), dist, { recursive: true });
  cpSync(new URL('today/robots.txt', here), new URL('robots.txt', dist));
  for (const language of LANGUAGES) {
    mkdirSync(new URL(`.${root(language)}/`, dist));
    for (const name of FILES) writeFileSync(new URL(`.${root(language)}/${name}.html`, dist), page(name, language));
  }
  cpSync(new URL(`.${root(ENGLISH)}/404.html`, dist), new URL('404.html', dist));
  // The language of each page once more as a header, for search engines that do not read hreflang.
  const headers = LANGUAGES.map((language) => `${root(language)}/*\n  Content-Language: ${written(language)}\n`);
  writeFileSync(new URL('_headers', dist), [read('today/_headers'), ...headers].join('\n'));
  const all = LANGUAGES.flatMap((language) => PAGES.map((page) => root(language) + page));
  writeFileSync(new URL('sitemap.xml', dist), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...all, '/play/'].map((page) => `<url><loc>${SITE}${page}</loc></url>`).join('\n')}
</urlset>
`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) build(new URL('dist/', here));
