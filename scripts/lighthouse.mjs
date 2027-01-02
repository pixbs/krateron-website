// Accessibility, best practices and SEO are 100, or this fails: all English pages on phone and desktop, and the first page
// of each other language, for they share the templates. `all`: every page in every language. Or the pages that are named,
// on both; the questionnaire is hidden from search engines, so its SEO is not measured.
//   node scripts/lighthouse.mjs http://localhost:3000 [all | /en/ /en/survey ...]
import { execFile } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { promisify } from 'node:util';

const LIGHTHOUSE = 'lighthouse@13.9.1';
const [site, ...asked] = process.argv.slice(2), all = asked[0] === 'all', run = promisify(execFile);

// Every page the sitemap names. The web game is no page of this site.
async function listed() {
  const sitemap = await (await fetch(`${site}/sitemap.xml`)).text();
  return [...sitemap.matchAll(/<loc>(.+?)<\/loc>/g)].map(([, page]) => new URL(page).pathname).filter((page) => page !== '/play/');
}
const english = (page) => page.startsWith('/en/');
const jobs = asked.length && !all ? asked.flatMap((page) => ['phone', 'desktop'].map((device) => [page, device]))
  : (await listed()).filter((page) => all || english(page) || page.endsWith('/')).flatMap((page) => (english(page) ? ['phone', 'desktop'] : ['phone']).map((device) => [page, device]));

async function measure([page, device]) {
  const flags = ['--quiet', '--output=json', '--throttling-method=provided', '--disable-full-page-screenshot', '--chrome-flags=--headless=new', `--only-categories=accessibility,best-practices${page.endsWith('/survey') ? '' : ',seo'}`];
  if (device === 'desktop') flags.push('--preset=desktop');
  const { stdout } = await run('npx', ['--yes', LIGHTHOUSE, site + page, ...flags], { maxBuffer: 1e9, shell: process.platform === 'win32' });
  const { categories, audits } = JSON.parse(stdout), parts = Object.values(categories);
  const lost = parts.flatMap(({ auditRefs }) => auditRefs).filter(({ id, weight }) => weight && audits[id].score !== null && audits[id].score < 1);
  console.log([`${page} ${device}: ${parts.map(({ title, score }) => `${title} ${Math.round(score * 100)}`).join(', ')}`,
    ...lost.map(({ id }) => `${id}: ${audits[id].title} ${JSON.stringify(audits[id].details?.items?.slice(0, 3) ?? '')}`)].join('\n  '));
  return parts.every(({ score }) => score === 1);
}

const good = [];
await Promise.all(Array.from({ length: Math.min(3, availableParallelism()) }, async () => {
  while (jobs.length) good.push(await measure(jobs.shift()));
}));
if (!good.every(Boolean)) process.exit(1);
