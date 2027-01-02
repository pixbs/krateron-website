# From Cloudflare to Vercel

The way from today's site to the one on Payload, step by step, and back. Nothing of it is done yet (2027-01-02).

- **Owner**: only the owner can do it: money, passwords, contracts, the domain.
- **Agent**: anybody with access to the repository and the Vercel team.
- Every step says how to see that it worked. Not seen: stop there.

## Decide first

**Owner: free plan or Pro?** Advice: build and test on the free plan, **change to Pro, $20 a month, before the domain moves** (step 10).

- The free plan is for "personal or non-commercial use" only: [terms, section 4](https://vercel.com/legal/terms). They do not say what commercial means. A game that sells things is not safely inside.
- Vercel's contract on personal data covers Pro and Enterprise, not the free plan: [data processing addendum](https://vercel.com/legal/dpa). The site keeps the answers of the questionnaire, and the privacy policy may name such a contract only if there is one.
- On the free plan, too much use can pause the whole team, all its sites with it, and [it does not start again by itself](https://vercel.com/docs/errors/deployment_paused).

## What a merge into `main` does today

Cloudflare builds every push to `main` and puts it online: Worker `krateron-website`, Settings, Builds.

| When `payload` is merged into `main` | What happens |
|---|---|
| `worker.js`, `wrangler.jsonc` and `today` are still there | Cloudflare puts today's site online again, with the texts of `words` from the merge. A new privacy policy would be online before the new hosts are |
| They are gone | The build fails, the version before stays online |
| The domain already points to Vercel | `wrangler.jsonc` claims krateron.com for the Worker ([custom domain](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)), so a build may fail or take the domain back |

So the builds are stopped first, step 11. The Worker itself stays: it is the way back.

## State

2027-01-02: steps 1 to 5 and 7 are done, by an agent over the command line of Vercel. Every address of today answers there, with the same words but for the privacy policy, and looks the same on phone and desktop. krateron.com is still at Cloudflare. The owner stays on the free plan for now.

## Build it beside today's site

Visitors see nothing of steps 1 to 9.

1. **Agent: the new site is complete.** All parts of [#21](https://github.com/pixbs/krateron-website/issues/21) are in `payload` and `ci` is green. `privacy.date` in all files of `words` is the planned day of the switch, and the policy names Vercel and Neon.
2. **Owner: the Vercel project.** Import `pixbs/krateron-website`, name `krateron-website`.
   - The first deployment comes from `main` and is of no use. Nobody is led there.
   - Settings, Environments, Production, [Branch Tracking](https://vercel.com/docs/git#customizing-the-production-branch): `payload`.
   - Nothing else to set: `vercel.json` names framework, build command, region `fra1` and the daily cleanup, `package.json` the version of Node.
   - Until step 15 Vercel also builds each push to `main`. That build is of no use, and no required check.
3. **Owner: the database.** Storage, Create Database, [Neon](https://neon.com/docs/guides/vercel-managed-integration). Plan Free, region Frankfurt (`aws-eu-central-1`), next to `fra1`.
   - Two of them, as dimm-os has: `krateron-website` for Production, `krateron-website-preview` for Preview. So no preview reaches the live data, and no answer of a player is copied. All previews share one.
   - By command: `vercel integration add neon --name <name> --meta region=fra1 --billing-plan free_v3 -e <environment> --no-env-pull`.
   - Leave "Sensitive" on.
4. **Owner: the pictures.** Storage, Blob, public, region Frankfurt. Connect it for Production and Preview and tick [**Add a read-write token env var to this connection**](https://vercel.com/docs/vercel-blob): Payload needs `BLOB_READ_WRITE_TOKEN`.
   - Two of them too, with the same names. By command: `vercel blob create-store <name> --access public --region fra1 -e <environment> --yes`.
5. **Owner: the environment variables.**

   | Name | Production | Preview | Value |
   |---|---|---|---|
   | `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | yes | yes | set by Neon |
   | `BLOB_READ_WRITE_TOKEN` | yes | yes | set by Blob |
   | `PAYLOAD_SECRET` | yes | yes, another one | long and random |
   | `CRON_SECRET` | yes | no | long and random. [Only production runs the cleanup](https://vercel.com/docs/cron-jobs) |
   | `ADMIN_EMAIL`, `ADMIN_PASSWORD` | yes | yes | the first admin |
   | `SITE_URL` | yes | no | `https://krateron.com`, from the start: links and sitemap are right before the domain moves |

   Not at Vercel: `ADDRESS`, only step 7 needs it. No mail service, no statistics.
6. **Owner: protection.** Settings, Deployment Protection: [Standard Protection](https://vercel.com/docs/deployment-protection#standard-protection). Previews ask for a sign-in, the production addresses are open. Web Analytics and Speed Insights stay off: the policy says there are no statistics.

   **Agent: the first deployment.** The next push to `payload` builds it. `pnpm run ci` runs the migrations, which make all tables, then the build. Read the build log: it names the migration `first`. "Ready" alone proves nothing.
7. **Owner: the content, once.** In Git Bash or the Mac's terminal, in this repository on `payload`:

   ```sh
   export DATABASE_URL='...'           # Neon, Connect, without Connection pooling, the default branch
   export BLOB_READ_WRITE_TOKEN='...'  # Vercel, Storage, the store
   export PAYLOAD_SECRET='...'         # that of Production
   export ADDRESS='...'                # the postal address, as in the imprint of today
   pnpm fill
   ```

   Close the terminal after it. Then Deployments, Redeploy: the pages are made from the database at each build. This is the only script that ever writes to the live database from a computer.
8. **Owner: the first admin.** It is made at the first start from `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Sign in at `/admin` of the address Vercel gave. Each agent gets a user of its own with the role Content and an API key.
9. **Agent: the new site against today's.** At the production address Vercel gave, `<new>` below, which needs no sign-in:

   ```sh
   new=https://<new>
   curl -s https://krateron.com/sitemap.xml | grep -o '<loc>[^<]*' | sed 's|<loc>https://krateron.com||' |
     while read -r p; do curl -s -o /dev/null -w "%{http_code} $p\n" "$new$p"; done | grep -v ^200   # prints nothing
   for p in / /privacy /imprint /support /play; do
     curl -s -o /dev/null -H 'Accept-Language: de' -w "%{http_code} $p %{redirect_url}\n" "$new$p"; done   # 302 to /de/..., /play 301
   ```

   - `SITE=https://<new> pnpm test:e2e`: addresses, heads, `hreflang`, headers, axe. It writes nothing. Then `node scripts/lighthouse.mjs https://<new> /en/ /en/privacy /en/survey`.
   - Pictures of old and new over each other: phone, tablet, desktop, in `en`, `de`, `ja`.
   - Canonical links, sitemap and share pictures name https://krateron.com.
   - Imprint and policy show the postal address, not the mark `(address)`.
   - No `Set-Cookie` on any page outside `/admin`. `/en/survey` says `noindex` and is not in the sitemap.
   - `/play/` starts, plays a move and starts again without net. Asked with its `ETag`, `/play/krateron.wasm` answers 304.

## The day of the switch

Half an hour. Order matters.

10. **Owner: Pro**, if that is the decision. Team, Settings, Billing. Then the date: is `privacy.date` today? If not, change it in the admin in all 15 languages, and in `words`.
11. **Owner: stop Cloudflare's builds.** Workers & Pages, `krateron-website`, Settings, Builds, [Disconnect](https://developers.cloudflare.com/workers/ci-cd/builds/#disconnecting-builds). Seen: a push shows no check `Workers Builds` any more.
12. **The certificate, ahead.** Browsers were told for a year to open krateron.com by HTTPS only. Without a certificate at Vercel there is no site. [Vercel's guide](https://vercel.com/docs/domains/pre-generating-ssl-certs).
    - **Owner**: project, Settings, Domains, add `krateron.com`, without www. Note the `A` value it shows. Today's site goes on: the DNS decides.
    - **Agent**: `vercel certs issue krateron.com --challenge-only` names a TXT record. **Owner**: add it at Cloudflare, DNS. **Agent**: `vercel certs issue krateron.com`.
    - Seen: `curl -I https://krateron.com/en/ --resolve krateron.com:443:<the A value>` answers 200 and `server: Vercel`.
13. **Owner: move the domain**, at Cloudflare, both parts within a minute. Who asks in between may be told "nothing there" for up to 30 minutes.
    - Worker `krateron-website`, Settings, Domains & Routes: remove `krateron.com`. Do not delete the Worker, nor its certificate.
    - DNS: `A`, name `@`, the value from step 12, **DNS only** (grey cloud), TTL 1 minute. Nothing else for `@` stays there: if the record of the Worker is still listed, delete it first.
    - The record and the rule for www stay as they are. So do the nameservers: the DNS stays at Cloudflare.
14. **Agent: look.** `curl -sI https://krateron.com/en/` says `server: Vercel`. Then step 9 once more with `new=https://krateron.com`, and `https://www.krateron.com` and `http://krateron.com` lead there. A game saved before the switch goes on at `/play/`.

## After it

15. **Agent: `payload` becomes `main`**, a quiet day later. First Vercel, Branch Tracking: `main`. Then one pull request `payload` into `main`, `Closes #21`. The merge is the next production deployment. Look once more.
16. **Two weeks later, the way back is no longer needed.**
    - **Agent**, an issue of its own: remove `worker.js`, `wrangler.jsonc`, `today`, `languages.js`, `test`, `scripts/build.mjs`, `scripts/live.mjs`, the job `today` in `.github/workflows/ci.yml`, the section "Until the switch" in `AGENTS.md`, and `cloudflare-workers` and `static-site` in `scripts/repo/apply-settings.sh`.
    - **Owner**: delete the Worker `krateron-website` at Cloudflare. **Never the Worker `krateron`: that is the game.**

## The way back

| What is wrong | What to do | Takes |
|---|---|---|
| The last deployment | Vercel, Deployments, [Instant Rollback](https://vercel.com/docs/instant-rollback). The free plan goes back one deployment only. It brings back code, not the database | seconds |
| The content or a migration | [Restore in Neon](https://neon.com/docs/introduction/plans), free plan: up to 6 hours back. Code goes forward, not back, after a migration that removes | minutes |
| The new site as a whole | **Owner**, at Cloudflare: delete the `A` record of `@`, then Worker `krateron-website`, Settings, Domains & Routes, Add, Custom Domain, `krateron.com` | up to 5 minutes |

The Worker still holds the last version of today's site, so no build is needed. That version's policy names Cloudflare alone, which is true again. Progress in the game stays: the address is the same.

## What is set at Cloudflare today, and where it goes

| Today | What it does | After the switch |
|---|---|---|
| Redirect rule and record for www | www leads to krateron.com | Stays at Cloudflare, unchanged |
| "Always Use HTTPS" | http leads to https | Stays on, for www. For krateron.com [Vercel does it by itself](https://vercel.com/docs/cdn-security/encryption) |
| Web Analytics off | No statistics, as the policy says | Stays off. With "DNS only" Cloudflare no longer touches a page. At Vercel, Web Analytics and Speed Insights stay off |
| Mail addresses not hidden, by `no-transform` in `today/_headers` | Cloudflare puts no script into a page | Not needed: as above |
| Build variable `ADDRESS` | The postal address in imprint and policy | In the admin, filled by step 7 |
| Worker `krateron` | The web game | Unchanged, behind `/play/` |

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

**Advice: Vercel passes it on.** One network, nothing to keep alive. Look at Usage, CDN Requests, once a month and after each release. Above 500,000 a month: take the other way for `/play*`, with the `/play` part of today's `worker.js`. Players notice nothing.

## Cost and limits

Free plans, a month, read on 2027-01-02.

| Service | Included | When it is used up |
|---|---|---|
| [Vercel Hobby](https://vercel.com/docs/plans/hobby) | 100 GB to visitors, 1,000,000 requests, 1,000,000 function calls, 4 hours of processor, 10 GB between network and functions, 5,000 picture sizes, logs for 1 hour. For the whole team, other sites too | Usually blocked for 30 days, the team can be paused |
| [Vercel cron](https://vercel.com/docs/cron-jobs/usage-and-pricing) | Once a day, some time within the hour. Enough for the cleanup | |
| [Vercel Blob](https://vercel.com/docs/vercel-blob/usage-and-pricing) | 1 GB, 10 GB to visitors, 10,000 reads, 2,000 writes | No pictures for 30 days |
| [Neon Free](https://neon.com/docs/introduction/plans) | 1 GB, 100 hours of a whole processor (400 of the smallest), 5 GB out, 10 branches, sleeps after 5 minutes | The database stops until the next month. Ready pages stay, admin and questionnaire do not |
| [Cloudflare Workers Free](https://developers.cloudflare.com/workers/platform/limits/) | Files without limit | |

With [Vercel Pro](https://vercel.com/docs/plans/pro-plan): $20 a month with one seat, $20 of use included, then more costs more. Set a limit under [Spend Management](https://vercel.com/docs/spend-management). Neon and Blob can stay as they are.

- The previews have a database of their own. `pnpm fill` fills it once.
