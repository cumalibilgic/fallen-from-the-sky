# Fallen from the Sky

Explore meteorites that fell to Earth: watch them fall, read their stories, and find the one nearest to you.

**[Open the map](https://cumalibilgic.github.io/fallen-from-the-sky/)** · English and Turkish · [Türkçe README](README.tr.md)

![A fireball crosses the sky, breaks apart over Türkiye and lights up the relief below](docs/fall.webp)

There are many meteorite maps. This one is about the moment of the fall and the people underneath it: a village that sold pieces of an asteroid by the gram, a woman hit by a stone during her nap, a king who hung one on a chain.

## What you can do

- **Watch a stone fall.** Touch a light on the globe. The fireball lights the terrain, breaks up and sends out a shock front.
- **Play 1,165 years of falls** and see where people were looking up, from Japan in 861 to today.
- **Read nine true stories**, from Ensisheim in 1492 to Koblenz in 2026, each with its sources.
- **Turn a real meteorite in your hands.** Eight NASA scans stand in for stones of a similar kind. Where no scan fits, a generated model is shown and labelled as one.
- **Find the one nearest to you**, by city or by device location. Your location never leaves the browser.
- **See what fell the year you were born**, and on your birthday in any year.
- **Compare sizes.** What was recovered is drawn to scale beside a coin, a football or a person.
- **Share any of the 32,327 meteorites** with its own link.

| | |
| --- | --- |
| ![The globe with stories beside it](docs/globe.jpg) | ![NASA scan of a howardite](docs/stone.jpg) |

![The falls recorded up to 1889 on the globe, above a timeline](docs/time.jpg)

There are no accounts, ads, trackers or third-party requests. The end-to-end tests check that last one.

## The stories

- [The village that sold pieces of Vesta](https://cumalibilgic.github.io/fallen-from-the-sky/story/saricicek/) · Sarıçiçek, Türkiye, 2015
- [The best thing to happen to a Chevy Malibu](https://cumalibilgic.github.io/fallen-from-the-sky/story/peekskill/) · Peekskill, New York, 1992
- [Ann Hodges was napping on the couch](https://cumalibilgic.github.io/fallen-from-the-sky/story/sylacauga/) · Sylacauga, Alabama, 1954
- [The stone on a chain](https://cumalibilgic.github.io/fallen-from-the-sky/story/ensisheim/) · Ensisheim, Alsace, 1492
- [The day science believed the witnesses](https://cumalibilgic.github.io/fallen-from-the-sky/story/laigle/) · L'Aigle, France, 1803
- [The one we saw coming](https://cumalibilgic.github.io/fallen-from-the-sky/story/almahata-sitta/) · Nubian Desert, Sudan, 2008
- [First the light, then the windows](https://cumalibilgic.github.io/fallen-from-the-sky/story/chelyabinsk/) · Chelyabinsk, Russia, 2013
- [A pile of soot on the driveway](https://cumalibilgic.github.io/fallen-from-the-sky/story/winchcombe/) · Winchcombe, England, 2021
- [A hole the size of a football](https://cumalibilgic.github.io/fallen-from-the-sky/story/koblenz/) · Koblenz, Germany, 2026

Each of these links has its own preview when you share it.

## How true is it?

- **Falls people saw** follow the [list of observed falls on German Wikipedia](https://de.wikipedia.org/wiki/Liste_der_Meteoritenf%C3%A4lle), which repeats the official catalogue up to 2026 and gives the day of most falls. **Finds** come from the older NASA list and end in 2013.
- 32 recent falls are not on the map because their place could not be confirmed. The year view still names them. For 127 others the mark is at the named town, or in seven cases only in the right region, and their pages say so.
- Koblenz (2026) has no official name yet and was added by hand.
- The exact position of Sarıçiçek comes second-hand from its Meteoritical Bulletin entry, which could not be opened to confirm it. The weight of Koblenz is a police estimate, and its point marks the district, not the house.
- The falls are illustrations, not simulations. The direction is real for Sarıçiçek, Peekskill, Almahata Sitta and Koblenz, where a source reports it. Path and scale are simplified everywhere.
- Stones that nobody saw fall are marked as such, and their animation says it is imagined.
- Dense patches in Antarctica and the deserts show where people searched, not where more fell.

### Errors corrected in the source list

Changes made by hand are recorded with their reasons in [`data/corrections.json`](data/corrections.json). The rest follow [`data/falls.json`](data/falls.json).

| Problem | Records | Fix |
| --- | --- | --- |
| Years before the 1582 calendar reform are one year early, so Ensisheim was dated 1491 | 8 | Moved forward one year |
| Later years that differ from the current catalogue, such as Sasagase (1688, now 1704) | 5 | Current year used |
| Listed as found, now recognised as observed falls | 6 | Marked as seen falling |
| Yamato meteorites from Antarctica placed on the equator | 223 | Latitude restored |
| Found on Mars (Meridiani Planum) and on the Moon (Hadley Rille) | 2 | Left off the map of Earth |
| Found in the year 2101 | 1 | Year left blank |

## Run it

You need Node.js 22.18 or later.

```bash
npm install
npm run dev        # http://localhost:4173
npm test           # data and unit tests
npm run build
npm run test:e2e   # needs Chrome and a build
```

`npm run falls` fetches the current list of observed falls into `data/falls.json`, and `npm run data` rebuilds the meteorite and city files. `npm run models` downloads the NASA scans and converts them. `npm run cards` retakes the link preview pictures. `npm run assets` rebuilds the relief map; it needs Python with Pillow and the Natural Earth raster linked in [`scripts/build-relief.py`](scripts/build-relief.py).

## How it is built

TypeScript and [three.js](https://threejs.org/), bundled by Vite into a static site. There is no UI framework and no server.

```
data/          raw list, observed falls and the corrections applied to them
scripts/       builds everything in public/ and the story pages
src/globe/     earth shader, markers, fall animation
src/specimen.ts  3D stone viewer
src/stories.ts   the stories, in both languages
src/i18n/      interface text and number formats
tests/         data, unit and end-to-end tests
```

Good additions: a story with solid sources, a missing recent fall with its reference, or another language. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to add each one.

## Licence

Code: [MIT](LICENSE). Data, models and font: see [CREDITS.md](CREDITS.md).
