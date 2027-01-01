// What each page must have, in each language, read from the files the build writes. `node --test` runs it, with nothing
// to install.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { chosen, LANGUAGES, root, written } from '../languages.js';
import { build, words } from '../scripts/build.mjs';
import worker from '../worker.js';

const PAGES = ['index', 'privacy', 'imprint', 'support', '404'], SEEN = PAGES.slice(0, 4);
const folder = mkdtempSync(join(tmpdir(), 'krateron-')), site = pathToFileURL(`${folder}/`);
build(site);
after(() => rmSync(folder, { recursive: true }));
const file = (path) => new URL(path, site);
const read = (path) => readFileSync(file(path), 'utf8');
const address = (name, language) => `https://krateron.com${root(language)}/${name === 'index' ? '' : name}`;
const one = (html, pattern) => {
  const found = [...html.matchAll(pattern)];
  assert.equal(found.length, 1, `${pattern} stands there ${found.length} times`);
  return found[0][1];
};
const meta = (html, name) => one(html, new RegExp(`<meta (?:name|property)="${name}" content="(.*)">`, 'g'));
// What each font can write, by letters/font.py.
const fonts = Object.fromEntries(readFileSync(new URL('../letters/can.txt', import.meta.url), 'utf8').trimEnd().split('\n').map((line) => [line.slice(0, line.indexOf(' ')), line.slice(line.indexOf(' ') + 1)]));
const names = Object.keys(words(LANGUAGES[0]));
const open = (text) => (text.match(/\{[a-z]+\}/g) ?? []).sort().join();

for (const language of LANGUAGES) {
  const headings = [...PAGES.map((name) => read(`.${root(language)}/${name}.html`)).join('').matchAll(/<h[12][^>]*>(.+?)<\/h[12]>/g)]
    .map(([, head]) => head.replace(/<[^>]+>/g, '').replaceAll('&amp;', '&'));

  test(`${language}: every word is there, with the same places`, () => {
    const own = words(language), english = words(LANGUAGES[0]);
    assert.deepEqual(Object.keys(own), names);
    for (const name of names) assert.equal(open(own[name]), open(english[name]), name);
  });

  test(`${language}: each character has a drawing`, () => {
    const can = (font) => fonts[font] ?? '', own = (big) => new Set(can(`krateron-${big}${language}`) + can(`krateron${big && '-big'}`));
    const [small, big] = [own(''), own('big-')], missing = (text, drawn) => [...text].filter((c) => !drawn.has(c)).join('');
    for (const [name, text] of Object.entries(words(language))) {
      assert.equal(missing(text.replace(/\]\([^)]+\)|\{[a-z]+\}/g, ''), small), '', name);
    }
    for (const head of headings) assert.equal(missing(head.replaceAll('&shy;', ''), big), '', head);
    assert.equal(missing(words(language)['home.line'], big), '');
  });

  test(`${language}: no word of a heading is wider than a phone`, () => {
    for (const head of headings) {
      for (const piece of head.split(/ |&shy;/)) assert.ok(/[\u2e80-\uffff]/.test(piece) || piece.length <= 14, `${piece}: put a ~ where it may break`);
    }
  });

  for (const name of PAGES) test(`${language}/${name}: head, one h1, links that lead somewhere`, () => {
    const html = read(`.${root(language)}/${name}.html`);
    assert.ok(html.startsWith(`<!doctype html>\n<html lang="${written(language)}">`));
    assert.doesNotMatch(html, /\{[a-z{]/);
    one(html, /<h1[ >]([^]*?)<\/h1>/g);
    for (const [, to, part] of html.matchAll(/(?:href|src)="(\/[^"#]*)#?([^"]*)"/g)) {
      const found = to === '/play/' || existsSync(file(`.${to}`)) || existsSync(file(`.${to}.html`));
      assert.ok(found, to);
      if (part) assert.ok(read(`.${to}.html`).includes(` id="${part}"`), `${to}#${part}`);
    }
    // The headers forbid it, and the policy promises that nothing comes from another site.
    assert.doesNotMatch(html, / style=| on[a-z]+=|<script src="http|<link rel="(?:stylesheet|preload|icon)" href="http/);
  });

  for (const name of SEEN) test(`${language}/${name}: search and sharing`, () => {
    const html = read(`.${root(language)}/${name}.html`), title = one(html, /<title>(.*)<\/title>/g);
    assert.ok([...title].length <= 60, title);
    // A character of Chinese says as much as two or three letters.
    const long = [...meta(html, 'description')].length, [least, most] = /^(ja|ko|zh)/.test(language) ? [30, 95] : [70, 160];
    assert.ok(long >= least && long <= most, `the description has ${long} letters`);
    assert.equal(one(html, /<link rel="canonical" href="(.*)">/g), address(name, language));
    assert.equal(meta(html, 'og:url'), address(name, language));
    assert.equal(meta(html, 'og:title'), title);
    for (const more of ['og:description', 'og:image', 'og:image:alt', 'og:type', 'og:site_name', 'og:locale']) assert.ok(meta(html, more));
    assert.ok(read('sitemap.xml').includes(`<loc>${address(name, language)}</loc>`));
    // Each page names all of them, itself too, and the address that chooses: only then search engines believe it.
    const named = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map(([, tag, to]) => [tag, to]);
    assert.deepEqual(named, [...LANGUAGES.map((other) => [other, address(name, other)]), ['x-default', address(name, 'en').replace('/en/', '/')]]);
  });

  test(`${language}: what is said to machines about the game can be read`, () => {
    const game = JSON.parse(one(read(`.${root(language)}/index.html`), /<script type="application\/ld\+json">([^]*?)<\/script>/g));
    assert.equal(game.name, 'Krateron');
  });
}

test('an address without a language leads to the one the browser asks for first', () => {
  for (const [asked, language] of [['de-AT,de;q=0.9,en;q=0.8', 'de'], ['nl,fr;q=0.7,uk;q=0.8', 'uk'], ['pt-PT', 'pt'], ['EN-gb', 'en'],
    ['fr;q=0,it;q=0.1', 'it'], ['nl', 'en'], ['*', 'en'], ['', 'en'], [undefined, 'en']]) assert.equal(chosen(asked), language, asked);
  const ask = (path, headers = {}) => worker.fetch(new Request(`https://krateron.com${path}`, { headers }), {});
  const answer = ask('/privacy?a=1', { 'accept-language': 'pl' });
  assert.deepEqual([answer.status, answer.headers.get('location'), answer.headers.get('vary')], [302, '/pl/privacy?a=1', 'accept-language']);
  assert.equal(ask('/').headers.get('location'), '/en/');
  assert.equal(ask('/play').headers.get('location'), '/play/');
});

test('titles and descriptions are all different', () => {
  for (const what of ['title', 'description']) {
    const all = LANGUAGES.flatMap((language) => Object.entries(words(language)).filter(([name]) => name.endsWith(`.${what}`)));
    assert.equal(new Set(all.map(([, text]) => text)).size, all.length, what);
  }
});

test('the postal address stands on imprint and policy as a mark only, for the repository is public', () => {
  for (const name of ['imprint', 'privacy']) assert.equal(read(`en/${name}.html`).split('(address)').length, 2);
});

test('the sharing picture has the size the pages name', () => {
  const png = readFileSync(file('assets/share.png'));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});

test('the module draws six planets, each in tones of its own', async () => {
  const { instance } = await WebAssembly.instantiate(readFileSync(file('assets/planet.wasm')));
  const game = instance.exports, [width, height] = [240, 240], nights = new Set();
  game.start(2);
  game.still(true);
  game.lay(width, height, 120, 130, 90);
  for (let planet = 0; planet < 6; planet++) {
    game.go(planet);
    const from = game.frame(0); // may move the memory
    const pixels = new Uint32Array(game.memory.buffer, from, width * height);
    assert.equal(game.at(), planet);
    assert.ok(new Set(pixels).size > 6, `planet ${planet} is empty`);
    nights.add(game.tone(0));
  }
  assert.equal(nights.size, 6);
});
