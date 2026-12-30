# Krateron website

![The name Krateron over a planet of ice](public/assets/share.png)

The website of [Krateron](https://github.com/pixbs/krateron-strategy), a turn-based strategy game on a small planet: https://krateron.com. The game itself runs at https://krateron.com/play.

Plain HTML, CSS and JavaScript. The planet is drawn by the game's own code, as WebAssembly. Drag turns it, a tap brings the next one. The site speaks the 15 languages of the game, each under its own address: `/en/`, `/de/`, `/ja/`.

```sh
npx wrangler dev    # the site, at http://localhost:8787
node --test         # the tests
```

[AGENTS.md](AGENTS.md) says how a change gets in. Only collaborators can open pull requests. If you see something wrong, open an issue.

[Privacy policy](https://krateron.com/privacy), [imprint](https://krateron.com/imprint)

## Licence

Source-available, not open source. You may use it for any non-commercial purpose, with attribution.

- The code is under the [PolyForm Noncommercial License 1.0.0](LICENSE).
- The design, the pictures and the texts are under [CC BY-NC 4.0](LICENSE-DESIGN).
- The Japanese, Korean and Chinese letters are under the [SIL Open Font License 1.1](LICENSE-LETTERS).
- Not licensed at all: the name and the mark.
