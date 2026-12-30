# Krateron website: rules for coding agents

https://krateron.com: one screen that leads to the stores and to the web game, and the pages the law and the stores ask for. Plain HTML, CSS and JavaScript. One small script makes the pages out of templates and words. No framework, no dependency, no `package.json`.

## Enforced, not asked

1. No tool attribution anywhere: no co-author trailer or "generated with" line in a commit, pull request, issue or comment, no session link, no tool's name in a branch, no bot as author.
2. A pull request title is a Conventional Commit: `feat: a badge for the App Store`.
3. A pull request closes one issue: its description starts with `Closes #n`.
4. Accessibility, best practices and SEO are 100 in Lighthouse, on every page, phone and desktop.

The commit hook, `.claude/hooks/guard.js` and the required checks `conventions` and `ci` enforce these. Do not work around them. The repository's rules are set by `scripts/repo/apply-settings.sh` from the files here; a change to them is a pull request.
Once for each clone: `git config core.hooksPath .githooks`.

## From issue to merge

Branch `<type>/<issue>-<slug>` from `main`. Build only what the issue lists. Look at it at phone, tablet and desktop size. Open one pull request, then `gh pr merge <n> --squash --auto`. A merge puts the site online by itself. The check `Workers Builds` on `main` says whether it worked.

## The privacy policy tells the truth

`words/en.txt`, the lines `privacy.*`, says what the game and this site really do. Something changes that touches data (statistics, an account, ads, a purchase, a permission, a call to the internet, another host, a form): the policy changes in the same pull request, before it goes online, with a new date in `privacy.date`. For a change in the game: before that version ships.

## Where things are

| What | Where |
|---|---|
| Pages | `pages`, one template each, shared parts in `pages/parts` |
| All texts | `words`, one file for each language: a name, a colon, a blank, the text, as in the game. English is the source, a missing line stops the build |
| The languages | `languages.js` |
| What makes them | `scripts/build.mjs` writes `dist`. `wrangler` runs it by itself |
| Style, script of the first page, pictures, letters | `public/assets` |
| Security headers | `public/_headers`. Scripts, styles and pictures come from this site only, inline styles are refused |
| Addresses that only choose a language, and the game under `/play` | `worker.js`. The game is the Worker `krateron`, which [krateron-strategy](https://github.com/pixbs/krateron-strategy) deploys. Its version is that of the last release |
| The planets | `public/assets/planet.wasm`, cut out of the game by `planet/build.sh` |
| The letters | made from those of the game by `letters/font.py`. Its head says from what |
| The postal address | The build variable `ADDRESS` at Cloudflare. On any other computer the pages say `(address)`. It never goes into a file, an issue or a pull request |
| How it goes online | Cloudflare, Worker `krateron-website`, Settings, Builds. No build command. Deploy: `npx --yes wrangler@4.177.0 deploy && node scripts/live.mjs https://krateron.com`. Preview: `npx --yes wrangler@4.177.0 preview` |
| Set by hand for the domain at Cloudflare | Redirect rule from www to krateron.com, with a record for www. "Always Use HTTPS" is on. Web Analytics must stay off: the privacy policy says there are no statistics |

A badge that leads nowhere yet is a `div`. With the release it becomes a link: the comment in `pages/index.html` says how.

## Languages

Those of the game, https://github.com/pixbs/krateron-strategy, `docs/words.md`.

- Every language has its own addresses, English too: `/en/`, `/de/privacy`. One address, one language, always. `/`, `/privacy`, `/imprint` and `/support` only lead on, by the languages of the browser, and keep nothing. For the stores and in the game these are the ones to link.
- Each page names all its languages and the address that chooses (`hreflang`, `x-default`), and says its own in `lang` and in the header `Content-Language`.
- A text changes: in all files of `words`, in the same pull request. The policy says the same in every language, no more and no less.
- A new language: its file in `words`, a line in `languages.js`, then `letters/font.py` if it is written in characters. Somebody who did not write it reads it once.

## Commands

| Command | Does |
|---|---|
| `npx wrangler dev` | the site at http://localhost:8787, without the game |
| `node --test` | what each page must have, and that the module draws |
| `node scripts/lighthouse.mjs http://localhost:8787` | rule 4, half a minute |
| `node scripts/live.mjs https://krateron.com` | the live site is what the files say |

## Smallest diff that passes

Only what the issue lists. A comment is one sentence that says why. No new dependency.
