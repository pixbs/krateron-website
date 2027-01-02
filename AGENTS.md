# Krateron website: rules for coding agents

https://krateron.com: one screen that leads to the stores and to the web game, the pages the law and the stores ask for, and a hidden questionnaire. Payload CMS 4 (beta), Next.js 16, Postgres on Neon, Vercel. 15 languages.

**Section blocks know nothing about the content and are reusable on any page. All SEO comes from the admin.** What that means: "Blocks" below.

## Enforced, not asked

1. No tool attribution anywhere: no co-author trailer or "generated with" line in a commit, pull request, issue or comment, no session link, no tool's name in a branch, no bot as author.
2. A pull request title is a Conventional Commit: `feat: a badge for the App Store`.
3. A pull request closes one issue: its description starts with `Closes #n`.
4. Accessibility, best practices and SEO are 100 in Lighthouse, on every page, phone and desktop.

The commit hook, `.claude/hooks/guard.js` and the required checks `conventions` and `ci` enforce these. Do not work around them. The repository's rules are set by `scripts/repo/apply-settings.sh` from the files here; a change to them is a pull request.
Once for each clone, if `pnpm install` has not done it: `git config core.hooksPath .githooks`.

## Until the switch

- https://krateron.com is still the site before this one: plain HTML on Cloudflare, out of `worker.js`, `wrangler.jsonc`, `languages.js`, `today`, `words` and `public`. Its tests stay green.
- **Every push to `main` puts that site online.** Work for the new site goes into the branch `payload`, by pull requests against it.
- The way over, step by step, and the way back: [docs/switch.md](docs/switch.md). Only the owner says when.

## From issue to merge

Branch `<type>/<issue>-<slug>` from `payload`, after the switch from `main`. Build only what the issue lists; above about 800 hand-written lines, stop and split it. Look at it at phone, tablet and desktop size. Open one pull request: `Closes #n`, up to three lines on what changed. When `ci` and `conventions` are green: `gh pr merge <n> --squash`. Nothing makes `payload` wait for them, so look first. GitHub closes an issue by itself only for `main`: for `payload` close it by hand.

## Blocks

- A block is named by what it does, never by Krateron. No text, picture, link or number of the site stands in code: everything comes from the admin.
- It can stand on any page, in any order, more than once. Nothing breaks when a text is long, missing or in another language, or when a list has one item or ten.
- Title, description, share picture and structured data of a page are fields in the admin, for each language. Code only writes them out.
- A block is done only with its picture for the admin, `public/blocks/<slug>.webp`, which shows neutral content.
- `hidden` on a page: noindex, not in the sitemap, linked from nowhere.

## The privacy policy tells the truth

It says what the game and this site really do. Something changes that touches data (statistics, an account, ads, a purchase, a permission, a call to the internet, another host, a form, a new question in the questionnaire): the policy changes first, in all languages, with a new date. For a change in the game: before that version ships.

- Before the switch: the lines `privacy.*` in every file of `words`, in the same pull request. After it: the page `privacy` in the admin.
- No statistics, no cookies for visitors, nothing loaded from other sites, no mail to third parties.
- The postal address never stands in a file, an issue or a pull request: the repository is public. It is in the admin, and in `ADDRESS` only while `pnpm fill` runs.

## Languages

Those of the game, https://github.com/pixbs/krateron-strategy, `docs/words.md`: en, de, fr, es, pt, it, pl, tr, id, uk, ru, ja, ko, zh-hans, zh-hant.

- Every language has its own addresses, English too: `/en/`, `/de/privacy`. One address, one language, always. An address without a language only leads on, by the languages of the browser, and keeps nothing. For the stores and in the game these are the ones to link: https://krateron.com/privacy.
- Each page names all its languages and the address that chooses (`hreflang`, `x-default`).
- A text changes: in all languages at once. The policy says the same in every language, no more and no less.
- A new language: `src/i18n/address.ts`, its words of the interface in `src/i18n`, a migration, the letters, then the texts in the admin. Somebody who did not write it reads it once.

## Where things go

| What | Where |
|---|---|
| Routes: the site, the admin | `src/app/(frontend)`, `src/app/(payload)` |
| An address without a language, slashes | `src/proxy.ts` |
| The only place that calls Payload for the site | `src/data` |
| What the admin holds | `src/collections`, `src/globals`, `src/blocks`, `src/fields` |
| The design system in layers: `atoms`, `molecules`, `organisms`, `templates`. Each is built from the layer below. Raw values stand in the tokens alone, stylelint enforces it | `src/ds` |
| Languages, addresses, the words of the interface | `src/i18n` |
| How an agent writes content over MCP | `src/mcp.ts` |
| The first content, out of `words`. Only for an empty database | `src/fill`, `pnpm fill` |
| Headers, the way to the web game | `next.config.ts` |
| The planet: a module cut out of the game. `planet/build.sh` makes `public/assets/planet.wasm` and names the commit of the game | `planet` |
| The letters of the game as web fonts. New characters in Japanese, Korean or Chinese: run `letters/font.py` once more. `letters/can.txt` lists what each font can write | `letters`, `public/assets/*.woff2` |
| Hosting, cost, the web game behind `/play/` | `docs/switch.md` |

**`/play/` is the web game and stays at this address**: browsers keep the progress of its players under it. It is a Worker at Cloudflare that the game's own repository deploys.

## Payload and Next.js

- This is Payload 4 beta. The types and docs in `node_modules` and `payloadcms.com/docs/beta` win over memory. Always write out `depth`, `locale`, `fallbackLocale`, `versions` and access.
- Reuse first: Payload's drafts, localisation, uploads, blocks, form builder, jobs queue, MCP plugin and rich text come before code of our own.
- Read before writing code for either: Payload's agent skill at `node_modules/payload/skills/payload/SKILL.md`, and the docs Next.js ships at `node_modules/next/dist/docs/`.

## The database

- The local database is a sandbox: when the migration tool asks a question, wipe it. Several worktrees at once: a database of its own for each, in `DATABASE_URL`.
- Only `payload migrate` in a build ever touches preview or production. No dev server, test or script does. One exception: `pnpm fill`, once, by the owner, before the switch.
- One migration when the feature is finished. A migration only adds or only removes; a removing one merges alone, and after it production is fixed forward.

## Commands

| Command | Does |
|---|---|
| `pnpm dev` | the site and the admin at http://localhost:3000 |
| `pnpm fill` | today's pages in all languages, into an empty database |
| `pnpm format`, `pnpm lint`, `pnpm typecheck` | what `ci` checks first |
| `pnpm generate:types`, `pnpm generate:importmap` | after a change to a collection, a block or a part of the admin |
| `pnpm payload migrate:create <name>` | the migration for it |
| `pnpm test:unit`, `pnpm test:int` | the tests, `test:int` with the database |
| `pnpm build` | the production build |
| `pnpm test:e2e` | the whole site in a browser, over the production build with what `pnpm fill` wrote. `SITE=https://<address>` before it: looks at a site that is online and writes nothing |
| `node scripts/lighthouse.mjs <address> /en/ ...` | Lighthouse on phone and desktop for the pages named |
| `node --test`, `npx wrangler dev` | the site before this one: its tests, and the site at http://localhost:8787. Until the switch |

## Smallest diff that passes

Only what the issue lists. No export without a caller. No new dependency without a word on why. A comment is one sentence that says why. An admin description is one line or absent. A test asserts a behaviour the issue lists.
