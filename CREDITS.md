# Credits and licences

The MIT licence covers the code. Data, models and fonts keep their own terms.

| What | Source | Terms |
| --- | --- | --- |
| `data/meteorites-raw.csv` | The Meteoritical Society, published as NASA's *Meteorite Landings*, taken from the [TidyTuesday copy](https://github.com/rfordatascience/tidytuesday/tree/main/data/2019/2019-06-11) | The TidyTuesday repository is CC0. NASA's catalogue page gives no licence for the original list ("License not specified"). |
| `data/falls.json` and `public/data/meteorites.json` | Days, years and recent falls from German Wikipedia, [Liste der Meteoritenfälle](https://de.wikipedia.org/wiki/Liste_der_Meteoritenf%C3%A4lle) and [its authors](https://de.wikipedia.org/w/index.php?title=Liste_der_Meteoritenf%C3%A4lle&action=history). The exact revision is named in `data/falls.json`. | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), which also applies to these two files. Translated, filtered and merged with the list above. |
| `data/fall-places.json` | GeoNames | CC BY 4.0. Matched by hand. |
| `public/data/places.json` | [GeoNames](https://www.geonames.org/) `cities15000` | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Filtered and rounded. |
| `public/textures/relief-*.webp` | [Natural Earth](https://www.naturalearthdata.com/) 1:50m Shaded Relief | Public domain. Masked with the land outline. |
| `public/cards/*.jpg`, `docs/*` | Pictures of this site | Relief from Natural Earth, stone from NASA |
| `public/data/outlines.json` | Natural Earth through [world-atlas](https://github.com/topojson/world-atlas) | Public domain data, ISC package |
| `public/models/*.glb` | [NASA Astromaterials 3D](https://ares.jsc.nasa.gov/astromaterials3d/) | Public domain. Simplified and compressed for the web. |
| Bricolage Grotesque | [Mathieu Triay](https://github.com/ateliertriay/bricolage), through Fontsource | SIL Open Font License 1.1 |
| three.js | [mrdoob/three.js](https://github.com/mrdoob/three.js) | MIT |

## NASA credit line

NASA/These 3D reconstructed image data were produced at the Antarctic Meteorite Sample Laboratory Facility for Astromaterials 3D in NASA's Acquisition & Curation Office and were funded by NASA Planetary Data Archiving, Restoration, and Tools Program, Proposal No.: 15-PDART15_2-0041.

Samples used: ALH 84001,55 · GRO 17049,0 · GRO 17059,0 · GRO 17102,0 · LAR 12326,32 · LON 94102,37 · MIL 07411,0 · MIL 090036,35.

NASA does not endorse this project.

## Stories

The sources of each story are linked under it on the site and listed in [`src/stories.ts`](src/stories.ts).
