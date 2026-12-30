// Looks at the site after a deploy: every page as in `dist`, the game under /play, and nothing added on the way.
//   node scripts/live.mjs https://krateron.com
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';

const site = process.argv[2], dist = new URL('../dist/', import.meta.url);
const files = readdirSync(dist, { recursive: true }).filter((name) => /\.(html|txt|xml)$/.test(name) && !name.endsWith('404.html'));

async function look() {
  await Promise.all(files.map(async (name) => {
    const path = `/${name.replace(/(index)?\.html$/, '')}`, answer = await fetch(site + path);
    assert.equal(answer.status, 200, path);
    // Cloudflare can add statistics, hide mail addresses or write into robots.txt: settings of the domain, see AGENTS.md.
    assert.ok(await answer.text() === readFileSync(new URL(name, dist), 'utf8'), `${path} is not what the file says`);
  }));
  const german = await fetch(site, { headers: { 'accept-language': 'de-AT,en;q=0.5' }, redirect: 'manual' });
  assert.equal(german.headers.get('location'), '/de/');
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
console.log(`${site} is as it should be, ${files.length} files.`);
