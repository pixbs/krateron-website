// Accessibility, best practices and SEO are 100 on every page, or this fails.
//   node scripts/lighthouse.mjs http://localhost:8787
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const LIGHTHOUSE = 'lighthouse@13.9.1';
const site = process.argv[2], run = promisify(execFile);
const measured = await Promise.all(['', 'privacy', 'imprint', 'support'].flatMap((page) => [[page, 'phone'], [page, 'desktop']]).map(async ([page, device]) => {
  const flags = ['--quiet', '--output=json', '--chrome-flags=--headless=new', '--only-categories=accessibility,best-practices,seo'];
  if (device === 'desktop') flags.push('--preset=desktop');
  const { stdout } = await run('npx', ['--yes', LIGHTHOUSE, `${site}/${page}`, ...flags], { maxBuffer: 1e9 });
  const { categories, audits } = JSON.parse(stdout);
  const scores = Object.values(categories).map(({ title, score }) => `${title} ${Math.round(score * 100)}`);
  const lost = Object.values(categories).flatMap(({ auditRefs }) => auditRefs).filter(({ id, weight }) => weight && audits[id].score !== null && audits[id].score < 1);
  return { page: `/${page} ${device}`, scores, lost: lost.map(({ id }) => `${id}: ${audits[id].title} ${JSON.stringify(audits[id].details?.items?.slice(0, 3) ?? '')}`) };
}));
for (const { page, scores, lost } of measured) console.log([`${page}: ${scores.join(', ')}`, ...lost].join('\n  '));
if (measured.some(({ scores }) => !scores.every((score) => score.endsWith(' 100')))) process.exit(1);
