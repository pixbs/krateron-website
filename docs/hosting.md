# Hosting

What runs where, how it is set, what it costs, and the way back. Checked on 2027-01-02, the day krateron.com moved to Vercel.

| What | Where |
|---|---|
| The site and the admin | Vercel, project `krateron-website`, team `pixbs-projects`, functions in Frankfurt (`fra1`) |
| The database | [Neon](https://neon.com/docs/guides/vercel-managed-integration), Frankfurt (`aws-eu-central-1`), made by Vercel's Storage |
| Pictures of the admin | Vercel Blob, public, Frankfurt |
| The web game, https://krateron.com/play/ | Cloudflare, Worker `krateron`, deployed by the game's own repository. Vercel passes it on |
| The DNS of krateron.com, and www | Cloudflare |
| Mail of the admin, such as a new password | [Resend](https://resend.com/domains), Ireland, the owner's own account |

- **A merge into `main` goes online.** Vercel builds it: `pnpm run ci` runs the migrations, then the build, which makes the pages from the database. A pull request gets a preview.
- Live and previews have a database and a Blob store each, `krateron-website` and `krateron-website-preview`. So no preview reaches the live data, and no answer of a player is copied. All previews share one.
- "Ready" alone proves nothing. Look: `SITE=https://krateron.com pnpm test:e2e`, which writes nothing, then `node scripts/lighthouse.mjs https://krateron.com /en/ /en/privacy /en/survey`.

## Settings at Vercel

`vercel.json` names framework, build command, region and the daily cleanup, `package.json` the version of Node. By hand:

- Settings, Environments, Production, [Branch Tracking](https://vercel.com/docs/git#customizing-the-production-branch): `main`.
- Settings, Domains: `krateron.com`, without www. The certificate renews by itself.
- Settings, Deployment Protection: [Standard Protection](https://vercel.com/docs/deployment-protection#standard-protection). Previews ask for a sign-in, the production addresses are open, https://krateron-website.vercel.app too.
- Web Analytics and Speed Insights stay off: the policy says there are no statistics.

| Variable | Production | Preview | Value |
|---|---|---|---|
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | yes | yes | set by Neon |
| `BLOB_READ_WRITE_TOKEN` | yes | yes | set by Blob |
| `PAYLOAD_SECRET` | yes | yes, another one | long and random. A new one makes every API key useless |
| `CRON_SECRET` | yes | no | long and random. [Only production runs the cleanup](https://vercel.com/docs/cron-jobs) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | yes | yes | the first admin, made at the first start |
| `SITE_URL` | yes | no | `https://krateron.com` |
| `SHEET_SECRET` | yes | no | long and random. Opens the answers of an anonymous form to Google Sheets; a new one closes every old address |
| `RESEND_API_KEY` | yes | no | made at Resend, "Sending access" only. Without it mail goes to the log |
| `RESEND_FROM_ADDRESS`, `RESEND_FROM_NAME` | yes | no | `noreply@krateron.com`, `Krateron` |

Not at Vercel: `ADDRESS`, which only `pnpm fill` reads. No statistics. Players get no mail: that would need the policy first.

An agent gets a user of its own in the admin, with the role Content and an API key.

## The answers in Google Sheets

An anonymous form shows an admin a formula, "For Google Sheets". In the first cell of a sheet it shows all answers, the newest first, and Google looks for new ones about once an hour. A sheet asks once to "Allow access".

- Whoever knows the address in the formula reads the answers, so the sheet is shared with nobody who should not.
- The nightly cleanup deletes an old answer here, and so it is gone from the sheet.
- The policy names Google for it. A form that is not anonymous has no formula.

## A new, empty database

- Neon: `vercel integration add neon --name <name> --meta region=fra1 --billing-plan free_v3 -e <environment> --no-env-pull`. Leave "Sensitive" on.
- Blob: `vercel blob create-store <name> --access public --region fra1 -e <environment> --yes`. Tick [**Add a read-write token env var to this connection**](https://vercel.com/docs/vercel-blob): Payload needs `BLOB_READ_WRITE_TOKEN`.
- The next deployment makes the tables: its build log names the migration `first`.
- Then the owner fills it, once, in Git Bash or the Mac's terminal, and closes the terminal after it:

  ```sh
  export DATABASE_URL='...'           # Neon, Connect, without Connection pooling, the default branch
  export BLOB_READ_WRITE_TOKEN='...'  # Vercel, Storage, the store
  export PAYLOAD_SECRET='...'         # that of the same environment
  export ADDRESS='...'                # the postal address, for imprint and policy
  pnpm fill
  ```

- Deployments, Redeploy: the pages are made from the database at each build.

## Settings at Cloudflare

The nameservers stay at Cloudflare. Nothing of Cloudflare stands in front of the site.

| What | Why |
|---|---|
| DNS: `A`, name `@`, the value Vercel shows under Domains, **DNS only** (grey cloud). Nothing else for `@` | Leads to Vercel |
| DNS: `resend._domainkey` (TXT), `send` and `rsend` (CNAME), `_dmarc` (TXT), **DNS only** | Resend may send as krateron.com. The values stand at Resend, Domains |
| Redirect rule and record for www | www leads to krateron.com |
| "Always Use HTTPS" on | For www. For krateron.com [Vercel does it by itself](https://vercel.com/docs/cdn-security/encryption) |
| Web Analytics off | No statistics, as the policy says |
| Worker `krateron` | **The game. Never delete it** |

Browsers were told for a year to open krateron.com by HTTPS only. Without a valid certificate there is no site. Before the domain moves to another host, its certificate is made [ahead](https://vercel.com/docs/domains/pre-generating-ssl-certs).

## The way back

| What is wrong | What to do | Takes |
|---|---|---|
| The last deployment | Vercel, Deployments, [Instant Rollback](https://vercel.com/docs/instant-rollback). The free plan goes back one deployment only. It brings back code, not the database | seconds |
| The content or a migration | [Restore in Neon](https://neon.com/docs/introduction/plans), free plan: up to 6 hours back. Code goes forward, not back, after a migration that removes | minutes |

After a rollback a merge into `main` [does not go online by itself](https://vercel.com/docs/instant-rollback) until somebody promotes a deployment.

## The web game

Browsers keep the progress of players under https://krateron.com. So `/play/` stays there. `next.config.ts` passes it on to the game's Worker.

Measured on 2027-01-02, the game's version of that day: 165 files with `sw.js`, 7.6 MB, of it `krateron.wasm` 6.6 MB, packed 2.2 MB. Counted from its code:

| Who | Requests | Data |
|---|---|---|
| A new player: the game loads, then `sw.js` fetches every file once more to play without net | about 195 | about 5.6 MB |
| The same player the next day | 1 or 2 | next to none |
| Each player after a new version | about 165 | about 3.1 MB |

What it costs to pass it on:

- Each file counts at Vercel as a [CDN request](https://vercel.com/docs/manage-cdn-usage) and as data to the visitor. "Fast Origin Transfer" is named only for functions, middleware, Blob and the data cache.
- Vercel [keeps what the other server allows](https://vercel.com/docs/routing/rewrites#caching-rewrites-to-external-origins). The game says `max-age=0, must-revalidate`, so nothing is kept. Leave it so: a kept file of an old version beside a new one breaks the game, and a kept file is counted all the same.
- Free plan, a month: 1,000,000 requests are some 5,000 new players, 100 GB some 18,000. **The requests run out first.** Pro includes [the same million](https://vercel.com/docs/pricing/flat-rate-cdn), then costs money instead of pausing.
- The Worker of the game has no code, and [files alone are free and without limit](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/). Its address on `workers.dev` is [meant for small projects](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/).

| | Vercel passes it on | Cloudflare stays in front of Vercel |
|---|---|---|
| How | `rewrites` in `next.config.ts`, already there | The `A` record with the orange cloud, and a Worker on the route `krateron.com/play*` |
| The game counts at Vercel | yes | no |
| Limit | some 5,000 new players a month | 100,000 Worker calls a day, some 500 new players a day. Then [Vercel passes it on, if the route is set to fail open](https://developers.cloudflare.com/workers/platform/limits/#daily-requests), until midnight UTC |
| Pages | One network | Two. [Vercel advises against it](https://vercel.com/docs/security/reverse-proxy) |
| Certificate | By itself | Vercel has to reach `/.well-known/acme-challenge/` over http without a redirect, so "Always Use HTTPS" goes off. Missed, the site is down when the certificate runs out |
| Cloudflare sees | The game's files | Every page, every answer, the admin's password |

**Advice: Vercel passes it on.** One network, nothing to keep alive. Look at Usage, CDN Requests, once a month and after each release. Above 500,000 a month: take the other way for `/play*`. Players notice nothing. That Worker leads `/play` to `/play/` (301), takes `/play` off the front of every other path and hands the request to the Worker `krateron` by a service binding.

## Cost and limits

The owner stays on the free plan for now (2027-01-02). What speaks for Pro, $20 a month:

- The free plan is for "personal or non-commercial use" only: [terms, section 4](https://vercel.com/legal/terms). They do not say what commercial means. A game that sells things is not safely inside.
- Vercel's contract on personal data covers Pro and Enterprise, not the free plan: [data processing addendum](https://vercel.com/legal/dpa). The site keeps the answers of the questionnaire, and the privacy policy may name such a contract only if there is one.
- On the free plan, too much use can pause the whole team, all its sites with it, and [it does not start again by itself](https://vercel.com/docs/errors/deployment_paused).

Free plans, a month:

| Service | Included | When it is used up |
|---|---|---|
| [Vercel Hobby](https://vercel.com/docs/plans/hobby) | 100 GB to visitors, 1,000,000 requests, 1,000,000 function calls, 4 hours of processor, 10 GB between network and functions, 5,000 picture sizes, logs for 1 hour. For the whole team, other sites too | Usually blocked for 30 days, the team can be paused |
| [Vercel cron](https://vercel.com/docs/cron-jobs/usage-and-pricing) | Once a day, some time within the hour. Enough for the cleanup | |
| [Vercel Blob](https://vercel.com/docs/vercel-blob/usage-and-pricing) | 1 GB, 10 GB to visitors, 10,000 reads, 2,000 writes | No pictures for 30 days |
| [Neon Free](https://neon.com/docs/introduction/plans) | 1 GB, 100 hours of a whole processor (400 of the smallest), 5 GB out, 10 branches, sleeps after 5 minutes | The database stops until the next month. Ready pages stay, admin and questionnaire do not |
| [Resend Free](https://resend.com/pricing) | 3,000 mails, 100 a day, 3 domains, for the whole account | Resend writes to the owner and offers a paid plan |
| [Cloudflare Workers Free](https://developers.cloudflare.com/workers/platform/limits/) | Files without limit | |

With [Vercel Pro](https://vercel.com/docs/plans/pro-plan): $20 a month with one seat, $20 of use included, then more costs more. Set a limit under [Spend Management](https://vercel.com/docs/spend-management). Neon and Blob can stay as they are.
