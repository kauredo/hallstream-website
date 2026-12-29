import { prefixed, routes, path, langsOf } from "../i18n/routes.ts";

// First published, and last changed in substance, for every indexable page.
// The sitemap's lastmod, the article meta tags and the TechArticle JSON-LD
// read this, so bump `modified` when a page's content changes. English and
// Portuguese share a page's dates.
const written: Record<string, { published: string; modified: string }> = {
  "/": { published: "2026-11-24", modified: "2026-12-29" },
  "/pt/": { published: "2026-11-24", modified: "2026-12-29" },
  "/guides/supported-consoles/": { published: "2026-11-24", modified: "2026-12-28" },
  "/pt/guides/supported-consoles/": { published: "2026-11-24", modified: "2026-12-28" },
  "/privacy/": { published: "2026-11-24", modified: "2026-12-11" },
  "/guides/stramatel-obs/": { published: "2026-12-28", modified: "2026-12-29" },
  "/pt/guides/stramatel-obs/": { published: "2026-12-28", modified: "2026-12-29" },
  "/guides/scoreboard-on-youtube/": { published: "2026-12-28", modified: "2026-12-28" },
  "/pt/guides/scoreboard-on-youtube/": { published: "2026-12-28", modified: "2026-12-28" },
  "/guides/daktronics-all-sport-5000-obs/": { published: "2026-12-28", modified: "2026-12-28" },
  "/pt/guides/daktronics-all-sport-5000-obs/": { published: "2026-12-28", modified: "2026-12-28" },
  "/pt/privacy/": { published: "2026-11-24", modified: "2026-12-11" },
  "/terms/": { published: "2026-11-30", modified: "2026-11-30" },
  "/pt/terms/": { published: "2026-11-30", modified: "2026-11-30" },
  "/vs/sl-live-stream/": { published: "2026-11-25", modified: "2026-12-28" },
};

// The nine newer languages went live together. Bump this when their
// translations land, or give a page its own line above.
const newer = { published: "2026-12-04", modified: "2026-12-04" };

// Pages of the newer languages that have changed since, or came later.
const newerPages: Partial<Record<keyof typeof routes, { published: string; modified: string }>> = {
  home: { published: "2026-12-04", modified: "2026-12-29" },
  consoles: { published: "2026-12-04", modified: "2026-12-28" },
  stramatelObs: { published: "2026-12-28", modified: "2026-12-29" },
  scoreYoutube: { published: "2026-12-28", modified: "2026-12-28" },
  daktronicsObs: { published: "2026-12-28", modified: "2026-12-28" },
};

const generated = Object.fromEntries(
  (Object.keys(routes) as (keyof typeof routes)[])
    .filter((id) => routes[id].indexed)
    .flatMap((id) => prefixed.filter((l) => l !== "pt" && langsOf(id).includes(l)).map((l) => [path(id, l), newerPages[id] ?? newer])),
);

export const pageDates: Record<string, { published: string; modified: string }> = { ...generated, ...written };
