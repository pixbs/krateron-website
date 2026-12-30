// Looks at the site after a deploy: every page as in the files, the game under /play, and nothing added on the way.
//   node scripts/live.mjs https://krateron.com
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';

const site = process.argv[2];
const file = (name) => readFileSync(new URL(`../public/${name}`, import.meta.url), 'utf8');

async function look() {
  for (const [path, name] of [['/', 'index.html'], ['/privacy', 'privacy.html'], ['/imprint', 'imprint.html'], ['/support', 'support.html'], ['/robots.txt', 'robots.txt'], ['/sitemap.xml', 'sitemap.xml']]) {
    const answer = await fetch(site + path), text = await answer.text();
    assert.equal(answer.status, 200, path);
    assert.ok(!text.includes('{{'), `${path}: the address is missing`);
    // Cloudflare can add statistics, hide mail addresses or write into robots.txt: the zone settings turn that off.
    const [before, after = ''] = file(name).split('{{ADDRESS}}');
    assert.ok(text.startsWith(before) && text.endsWith(after), `${path} is not what the file says`);
  }
  const game = await fetch(`${site}/play`);
  assert.equal(game.url, `${site}/play/`);
  assert.match(await game.text(), /<canvas/);
  assert.equal((await fetch(`${site}/nothing-here`)).status, 404);
}

// A new version, and a new domain even more so, takes a moment to reach every place.
for (let left = 12; ; left--) {
  try { await look(); break; } catch (error) {
    if (!left) throw error;
    console.log(`${error.message.split('\n')[0]}, once more`);
    await wait(10_000);
  }
}
console.log(`${site} is as it should be.`);
