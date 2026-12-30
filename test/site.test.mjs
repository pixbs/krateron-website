// What a page must have, read from the files. `node --test` runs it, with nothing to install.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const file = (path) => new URL(`../public/${path}`, import.meta.url);
const read = (path) => readFileSync(file(path), 'utf8');
const all = readdirSync(file('.')).filter((name) => name.endsWith('.html'));
const pages = all.filter((name) => name !== '404.html');
const address = (name) => `https://krateron.com/${name === 'index.html' ? '' : name.replace('.html', '')}`;
const one = (html, pattern) => {
  const found = [...html.matchAll(pattern)];
  assert.equal(found.length, 1, `${pattern} stands there ${found.length} times`);
  return found[0][1];
};

for (const name of all) {
  test(`${name}: head, one h1, links that lead somewhere`, () => {
    const html = read(name);
    assert.match(html, /^<!doctype html>\n<html lang="en">/);
    one(html, /<h1[ >]([^]*?)<\/h1>/g);
    assert.ok(one(html, /<title>(.*)<\/title>/g).length <= 60);
    for (const [, to] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
      const found = to === '/' || to === '/play/' || existsSync(file(to.slice(1))) || existsSync(file(`${to.slice(1)}.html`));
      assert.ok(found, to);
    }
    // The policy forbids it, and it promises that nothing comes from another site.
    assert.doesNotMatch(html, / style=| on[a-z]+=|<script src="http|<link rel="(?:stylesheet|preload|icon)" href="http/);
  });
}

for (const name of pages) {
  test(`${name}: search and sharing`, () => {
    const html = read(name), title = one(html, /<title>(.*)<\/title>/g);
    const description = one(html, /<meta name="description" content="(.*)">/g);
    assert.ok(description.length >= 70 && description.length <= 160, `description has ${description.length} letters`);
    assert.equal(one(html, /<link rel="canonical" href="(.*)">/g), address(name));
    assert.equal(one(html, /<meta property="og:url" content="(.*)">/g), address(name));
    assert.equal(one(html, /<meta property="og:title" content="(.*)">/g), title);
    for (const more of ['og:description', 'og:image', 'og:image:alt', 'og:type', 'og:site_name']) assert.ok(one(html, new RegExp(`<meta property="${more}" content="(.*)">`, 'g')));
    assert.ok(read('sitemap.xml').includes(`<loc>${address(name)}</loc>`));
  });
}

test('titles and descriptions are all different', () => {
  for (const pattern of [/<title>(.*)<\/title>/, /<meta name="description" content="(.*)">/]) {
    assert.equal(new Set(all.map((name) => read(name).match(pattern)[1])).size, all.length);
  }
});

test('what is said to machines about the game can be read', () => {
  const game = JSON.parse(read('index.html').match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1]);
  assert.equal(game.name, 'Krateron');
});

test('the sharing picture has the size the pages name', () => {
  const png = readFileSync(file('assets/share.png'));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});

test('the address stands on both pages as a mark only, for the repository is public', () => {
  for (const name of ['imprint.html', 'privacy.html']) assert.equal(read(name).split('{{ADDRESS}}').length, 2);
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
