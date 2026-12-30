// Accessibility, best practices and SEO are 100, or this fails: all English pages on phone and desktop, and the first page
// of each other language, for they share the templates. `all`: every page in every language.
//   node scripts/lighthouse.mjs http://localhost:8787 [all]
import { execFile } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { promisify } from 'node:util';
import { ENGLISH, LANGUAGES, PAGES, root } from '../languages.js';

const LIGHTHOUSE = 'lighthouse@13.9.1';
const [site, all] = process.argv.slice(2), run = promisify(execFile);
const jobs = LANGUAGES.flatMap((language) => (language === ENGLISH || all ? PAGES : ['/']).flatMap((page) =>
  (language === ENGLISH ? ['phone', 'desktop'] : ['phone']).map((device) => [root(language) + page, device])));

async function measure([page, device]) {
  const flags = ['--quiet', '--output=json', '--throttling-method=provided', '--disable-full-page-screenshot', '--chrome-flags=--headless=new', '--only-categories=accessibility,best-practices,seo'];
  if (device === 'desktop') flags.push('--preset=desktop');
  const { stdout } = await run('npx', ['--yes', LIGHTHOUSE, site + page, ...flags], { maxBuffer: 1e9 });
  const { categories, audits } = JSON.parse(stdout), parts = Object.values(categories);
  const lost = parts.flatMap(({ auditRefs }) => auditRefs).filter(({ id, weight }) => weight && audits[id].score !== null && audits[id].score < 1);
  console.log([`${page} ${device}: ${parts.map(({ title, score }) => `${title} ${Math.round(score * 100)}`).join(', ')}`,
    ...lost.map(({ id }) => `${id}: ${audits[id].title} ${JSON.stringify(audits[id].details?.items?.slice(0, 3) ?? '')}`)].join('\n  '));
  return parts.every(({ score }) => score === 1);
}

const good = [];
await Promise.all(Array.from({ length: Math.min(6, availableParallelism()) }, async () => {
  while (jobs.length) good.push(await measure(jobs.shift()));
}));
if (!good.every(Boolean)) process.exit(1);
