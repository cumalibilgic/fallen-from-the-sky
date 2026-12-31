# Contributing

Stories, corrections, missing falls and new languages are all welcome. If you would rather not write code, [open an issue](https://github.com/cumalibilgic/fallen-from-the-sky/issues/new/choose) with your sources. Turkish is fine too.

One rule matters more than the rest: **every claim needs a source that states it.** If a source leaves something open, the text leaves it open as well.

## Setup

You need Node.js 22.18 or later.

```bash
npm install
npm run dev     # http://localhost:4173
npm test
npm run build && npm run test:e2e   # needs Chrome
```

## Add a story

1. Find the meteorite on the map. The number after `?m=` in the address is its `id`.
2. Add an entry to `STORIES` in [`src/stories.ts`](src/stories.ts), in English and Turkish. If you write only one of them, say so in the pull request and we will sort out the other.
3. Set `from`, the compass bearing the fireball came from, only if a source reports it. Without it the site says the direction is made up.
4. With `npm run dev` running, `npm run cards -- your-slug` makes the picture for link previews. It needs Chrome.
5. Add the story to the lists in `README.md` and `README.tr.md`.

## Correct the data

Do not edit `public/data/meteorites.json`: it is generated.

- **A wrong value:** add it to [`data/corrections.json`](data/corrections.json) next to the similar entries, with its reason and source.
- **A recent fall that is not on the map:** add its place to [`data/fall-places.json`](data/fall-places.json), if a source tells you which place of that name it was.

Then run `npm run data` and `npm test`, and commit the generated file too.

## Add a language

1. Copy [`src/i18n/en.ts`](src/i18n/en.ts) and translate it. The type checker reports anything missing.
2. Add the language to [`src/i18n/index.ts`](src/i18n/index.ts), and its button to `drawHead` in [`src/main.ts`](src/main.ts).
3. Translate the stories. `npm run typecheck` lists every text that still needs it.

## Pull requests

Keep each one to a single subject. The tests run on every pull request, and changes to `main` go live once they pass.

By contributing you agree that your code is released under the [MIT licence](LICENSE). Changes to the two data files named in [CREDITS.md](CREDITS.md) fall under CC BY-SA 4.0.
