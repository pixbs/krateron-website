# Krateron website

![The name Krateron over a planet of ice](public/assets/share.png)

The website of [Krateron](https://github.com/pixbs/krateron-strategy), a turn-based strategy game on a small planet: https://krateron.com. The game itself runs at https://krateron.com/play.

The planet is drawn by the game's own code, as WebAssembly. Drag turns it, a tap brings the next one. The site speaks the 15 languages of the game, each under its own address: `/en/`, `/de/`, `/ja/`.

## Built with

Payload CMS 4, Next.js 16 and React 19 on Vercel, with Postgres on Neon.

Until the switch https://krateron.com is still the site before this one, plain HTML on Cloudflare: [docs/switch.md](docs/switch.md).

## Run it on your computer

You need Docker, Node 24 and pnpm 11.

1. Copy `.env.example` to `.env`.
2. `docker compose up -d` starts the database.
3. `pnpm install`, then `pnpm payload migrate` and `pnpm fill`: all pages in all languages, with a mark in place of the postal address.
4. `pnpm dev`. The site is at <http://localhost:3000>, the admin at <http://localhost:3000/admin>.
5. Sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`.

## Working on it

[AGENTS.md](AGENTS.md) says how a change gets in. Only collaborators can open pull requests. If you see something wrong, open an issue.

[Privacy policy](https://krateron.com/privacy), [imprint](https://krateron.com/imprint)

## Licence

Source-available, not open source. You may use it for any non-commercial purpose, with attribution.

- The code is under the [PolyForm Noncommercial License 1.0.0](LICENSE).
- The design, the pictures and the texts are under [CC BY-NC 4.0](LICENSE-DESIGN).
- The Japanese, Korean and Chinese letters are under the [SIL Open Font License 1.1](LICENSE-LETTERS).
- Not licensed at all: the name and the mark.
