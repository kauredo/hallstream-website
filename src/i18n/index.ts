import en from "./en.json";
import pt from "./pt.json";
import es from "./es.json";
import fr from "./fr.json";
import de from "./de.json";
import it from "./it.json";
import sl from "./sl.json";
import sr from "./sr.json";
import lt from "./lt.json";
import tr from "./tr.json";
import el from "./el.json";
import { isLang, prefixed, type Lang } from "./routes.ts";

export type Strings = typeof en;
const strings: Record<Lang, Strings> = { en, pt, es, fr, de, it, sl, sr, lt, tr, el };

export const t = (lang: Lang): Strings => strings[lang];

export { fill } from "../utils/fill.ts";

export const langFromUrl = (url: URL): Lang => {
  const first = url.pathname.split("/")[1] ?? "";
  return isLang(first) ? first : "en";
};

/** getStaticPaths for a page under src/pages/[lang]/: one per prefixed language. */
export const langPaths = () => prefixed.map((lang) => ({ params: { lang }, props: { lang } }));
