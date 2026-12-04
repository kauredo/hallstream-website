import { prefixed, routes, path, langsOf } from "../i18n/routes.ts";

// First published, and last changed in substance, for every indexable page.
// The sitemap's lastmod, the article meta tags and the TechArticle JSON-LD
// read this, so bump `modified` when a page's content changes. English and
// Portuguese share a page's dates.
const written: Record<string, { published: string; modified: string }> = {
  "/": { published: "2026-11-24", modified: "2026-12-04" },
  "/pt/": { published: "2026-11-24", modified: "2026-12-04" },
  "/guides/supported-consoles/": { published: "2026-11-24", modified: "2026-11-27" },
  "/pt/guides/supported-consoles/": { published: "2026-11-24", modified: "2026-11-27" },
  "/privacy/": { published: "2026-11-24", modified: "2026-12-04" },
  "/pt/privacy/": { published: "2026-11-24", modified: "2026-12-04" },
  "/terms/": { published: "2026-11-30", modified: "2026-11-30" },
  "/pt/terms/": { published: "2026-11-30", modified: "2026-11-30" },
  "/vs/sl-live-stream/": { published: "2026-11-25", modified: "2026-11-26" },
};

// The nine newer languages went live together. Bump this when their
// translations land, or give a page its own line above.
const newer = { published: "2026-12-04", modified: "2026-12-04" };

const generated = Object.fromEntries(
  (Object.keys(routes) as (keyof typeof routes)[])
    .filter((id) => routes[id].indexed)
    .flatMap((id) => prefixed.filter((l) => l !== "pt" && langsOf(id).includes(l)).map((l) => [path(id, l), newer])),
);

export const pageDates: Record<string, { published: string; modified: string }> = { ...generated, ...written };
