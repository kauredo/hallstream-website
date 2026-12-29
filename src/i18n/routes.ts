// The site's languages, in the order the language switch lists them.
// English lives at the root, every other language under /<code>/.
export const langs = ["en", "pt", "es", "fr", "de", "it", "sl", "sr", "lt", "tr", "el"] as const;
export type Lang = (typeof langs)[number];

/** The languages with a /<code>/ prefix. Their pages come from src/pages/[lang]/. */
export const prefixed = langs.filter((l) => l !== "en") as Exclude<Lang, "en">[];

export const isLang = (s: string): s is Lang => (langs as readonly string[]).includes(s);

/** html lang and hreflang per language. */
export const htmlLang: Record<Lang, string> = {
  en: "en",
  pt: "pt-PT",
  es: "es-ES",
  fr: "fr-FR",
  de: "de-DE",
  it: "it-IT",
  sl: "sl-SI",
  sr: "sr-Latn",
  lt: "lt-LT",
  tr: "tr-TR",
  el: "el-GR",
};

export const ogLocale: Record<Lang, string> = {
  en: "en_GB",
  pt: "pt_PT",
  es: "es_ES",
  fr: "fr_FR",
  de: "de_DE",
  it: "it_IT",
  sl: "sl_SI",
  sr: "sr_RS",
  lt: "lt_LT",
  tr: "tr_TR",
  el: "el_GR",
};

// Every page, by its English path. The language switch, hreflang and the
// canonical URL all read this, so a page added here gets all three. A page
// marked englishOnly has no other language: every language links its
// English URL, and its hreflang lists only en.
export const routes = {
  home: { path: "/", indexed: true },
  consoles: { path: "/guides/supported-consoles/", indexed: true },
  stramatelObs: { path: "/guides/stramatel-obs/", indexed: true },
  scoreYoutube: { path: "/guides/scoreboard-on-youtube/", indexed: true },
  daktronicsObs: { path: "/guides/daktronics-all-sport-5000-obs/", indexed: true },
  privacy: { path: "/privacy/", indexed: true },
  terms: { path: "/terms/", indexed: true },
  vsSlLiveStream: { path: "/vs/sl-live-stream/", indexed: true, englishOnly: true },
  notFound: { path: "/404/", indexed: false },
} as const;

export type RouteId = keyof typeof routes;

/** The languages a page exists in. */
export const langsOf = (id: RouteId): readonly Lang[] => ("englishOnly" in routes[id] ? ["en"] : langs);

/** The same page's path in a language, or its English path when it has no such language. */
export const path = (id: RouteId, lang: Lang): string => {
  const { path: en } = routes[id];
  return lang === "en" || !langsOf(id).includes(lang) ? en : `/${lang}${en}`;
};
