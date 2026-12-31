/**
 * One small page per story and language, so a shared link previews with its own title and picture.
 * Link previews do not run scripts; people are sent straight on to the map.
 */
import type { Plugin } from "vite";
import { STORIES, storyPath, type Story } from "../src/stories";
import type { Lang } from "../src/i18n";

const SITE = "https://cumalibilgic.github.io/fallen-from-the-sky/";
const LOCALE: Record<Lang, string> = { en: "en_GB", tr: "tr_TR" };
const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function page(story: Story, lang: Lang) {
  const path = storyPath(story, lang), up = "../".repeat(path.split("/").length - 1);
  const to = `${up}?m=${story.id}${lang === "en" ? "" : `&lang=${lang}`}`;
  const title = escape(story.title[lang]), text = escape(`${story.teaser[lang]}, ${story.date.slice(0, 4)}. ${story.body[lang][0]}`);
  return `<!doctype html>
<html lang="${lang}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
    <meta name="description" content="${text}" />
    <meta property="og:type" content="article" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${text}" />
    <meta property="og:url" content="${SITE}${path}" />
    <meta property="og:image" content="${SITE}cards/${story.slug}.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:locale" content="${LOCALE[lang]}" />
    <meta name="twitter:card" content="summary_large_image" />
    <script>location.replace(${JSON.stringify(to)});</script>
  </head>
  <body style="background: #0b0d0b">
    <a style="color: #c4d65a" href="${escape(to)}">${title}</a>
  </body>
</html>
`;
}

export function storyPages(): Plugin {
  const pages = new Map(STORIES.flatMap((s) => (Object.keys(s.title) as Lang[]).map((l) => [storyPath(s, l), page(s, l)])));
  return {
    name: "story-pages",
    generateBundle() {
      for (const [path, source] of pages) this.emitFile({ type: "asset", fileName: `${path}index.html`, source });
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const html = pages.get((req.url ?? "").slice(1));
        if (html) res.setHeader("content-type", "text/html").end(html); else next();
      });
    },
  };
}
