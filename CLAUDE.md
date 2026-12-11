# Hallstream website

Astro 7 static site for hallstream.com. The app is `../app` (its own repo, `kauredo/hallstream`); the brand package is `../marketing/brand/hallstream-brand/`. Never edit either from here.

## Commands

- `npm run build` must be clean. Then `npm test` (`node --experimental-strip-types --test`) and `npm run check:links`, which fails on any internal link or asset in `dist/` that does not resolve.
- `npm run test:build` (`test/build.test.ts`, slow) builds the site three times into a temp dir: as it is, with `HALLSTREAM_RELEASE_FIXTURE=test/fixtures/release.json` standing in for a Windows-only release, and with `test/fixtures/release-mac-linux.json` for one that also has the macOS and Linux files. Then it checks every download state, the page invariants and the links. Run it after touching the download button, the home page or `release.ts`.
- Bump a page's `modified` in `src/data/pageDates.ts` when its content changes. The sitemap's lastmod, the article meta tags and the TechArticle JSON-LD read it.
- `npm run og` re-renders `public/og/<page>-<code>.png` for every language after a title changes; `npm run og -- es fr` renders only those. A language with no image of its own shares the English one. `node scripts/crops.mjs [dir]` re-cuts the phone crops after a screenshot changes; then `node scripts/webp.mjs [dir]` rewrites the hero's WebP copies. Both default to `public/images`.
- Every URL ends in a slash (`trailingSlash: "always"`). Internal links and JSON-LD URLs use the slash form.

## Where the truth is

- What the product does: `../app/README.md`, `../app/docs/ROADMAP.md` and `../app/docs/CONTRACT.md`. The site states only what ships. More cable consoles (Fair-Play) are "coming", and Windows builds stay unsigned since SignPath declined; the Daktronics All Sport 5000 and the Bodet Scorepad on a cable ship as codes read and untested (the app's plan 020). Up to four cameras and an inset of a second camera ship since 0.1.5; per-camera frame rate does not. Five sports ship (basketball, futsal, handball, volleyball, soccer), and the Stramatel console is tested on basketball only; the pages say so. The app has shipped in Portuguese and English since 0.1.0, and in Spanish, French, German, Italian, Slovenian, Serbian, Lithuanian, Turkish and Greek since the release after 0.1.9: eleven languages in all.
- Every string lives in `src/i18n/<code>.json`, one catalog per language. en.json and pt.json are written by hand; pt is European Portuguese, in the app's own words (consola, caixa, mesa de marcação, desconto de tempo). The nine newer catalogs (es, fr, de, it, sl, sr, lt, tr, el) are machine-translated from en.json and keyed to it. A test fails when a catalog's keys differ from en.json's or a string has an em dash. Each catalog's `common.lang` holds only its own language's name and short label; the language switch reads every catalog for the names.
- `src/i18n/routes.ts` is the one list of languages and pages: English at `/…`, the others at `/<code>/…`, built from `src/pages/[lang]/`. The language switch, hreflang, canonical, og:locale and the sitemap read it, so a new language needs a catalog and its entries there, and no new page files. A page marked `englishOnly` (the vs pages) has no other language.
- `src/data/links.ts` holds every outbound link; the footer's cross-links get the utm parameters there.
- The design is the "Tuned in" redesign (Nov 2026): a Marcador band with the ticking score over the real on-air frame, then Soalho, calmed maple (`hardwood.jpg`, a real plank photo, under a Soalho claro veil, with a painted court) and Marcador sections. Tokens are in `src/styles/global.css`: Soalho and Marcador share the ground, Lâmpada lights things (the colon, the focus ring, the tip-off) and may own a surface or a rule (the painted key, the Coming later rule), Lâmpada funda for accent text on Soalho. Download buttons are Soalho or Marcador, never Lâmpada. Archivo only, headings condensed (`--display`, 72%) and heavy. Photo sources are in `docs/image-credits.md`.

## Copy rules

- `~/.claude/writing-style.md` tier 2 on every string, both languages. No em dashes, no invented numbers.
- Guides open with a direct-answer paragraph that stands alone when quoted.
- A vs page needs a source and a checked date for every fact about the alternative (`docs/vs-pages.md`). No placeholder goes live, and the footer does not link a vs page until one exists.
- The app's screenshots come in two languages: `public/images/` (Portuguese, for the pt pages) and `public/images/en/` (English, for every other language, chosen in `Home.astro`). `node scripts/app-shots.mjs <hall photo> [outdir]` renders them from a running app, its header says how to set the app up, and then `crops.mjs` and `webp.mjs` take the same folder.

## Releases and deploys

The build reads the latest release of `kauredo/hallstream` (`src/utils/github.ts`, `assets.ts`, `release.ts`). The app's `build.sh` uploads `Hallstream-<version>.zip`, which `parseAssets` reads as the Windows download. With no release, `fallback.ts` points the button at the releases page and the button says "Follow the first release on GitHub". With one, it reads "Download for Windows", the note names the version and size, and a second line explains the SmartScreen warning (`src/utils/downloadCopy.ts`, tested). When the release also carries `Hallstream-<version>-macos.dmg` and `Hallstream-<version>-linux-x64.tar.gz` (the app's plan 014), `toDownload` adds them to `others`, and the button grows a Mac and a Linux block with their own size and requirements, hidden until the visitor's system or a click on "Also for" picks one. A release without them shows Windows alone, and the JSON-LD `operatingSystem` follows the same files. A push to `main` deploys on Vercel, and a release of the app rebuilds the site through a deploy hook (the app's `release.yml`). `docs/launch.md` has the Vercel project, the domain and DNS state, and the open launch items.

`middleware.ts` (Vercel Routing Middleware) posts one record per real page load (domain, path, and an AI assistant's host when it referred the visit, or the fetcher's name when an AI assistant's bot opened the page) to the owner's analytics hub. It needs `PAGE_BEACON_URL` and `AI_BEACON_SECRET` on the Vercel project and does nothing without them. The privacy page's `count` paragraph describes it; change both together.

Conventional commits. Stage files by name.
