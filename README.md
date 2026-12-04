# hallstream.com

The website for [Hallstream](https://github.com/kauredo/hallstream), a free, open-source Windows app that streams a club's home games (basketball, futsal, handball, volleyball or soccer) to YouTube with the score on screen.

It is a static Astro 5 site, in English at `/` and ten more languages under `/<code>/` (European Portuguese at `/pt/`), deployed on Vercel. `src/i18n/routes.ts` lists the languages and the pages.

## Commands

```sh
npm install
npm run dev            # http://localhost:4321
npm run build          # static site in dist/
npm run preview        # serve dist/
npm test               # unit tests (node --experimental-strip-types --test)
npm run check:links    # every internal link and asset in dist/ resolves
npm run og             # re-render the share images into public/og/
npm run icons          # re-render the favicons from the brand app icon
node scripts/crops.mjs # re-cut the phone crops after replacing a screenshot
```

The build reads the latest release of `kauredo/hallstream` from the GitHub API. Set `GITHUB_TOKEN` for a higher rate limit. With no release, the download button reads "Follow the first release on GitHub" and links to the releases page.

## Pages

| Route | Page |
|---|---|
| `/`, `/<code>/` | Home |
| `/guides/supported-consoles/`, `/<code>/guides/supported-consoles/` | Supported consoles |
| `/privacy/`, `/<code>/privacy/` | Privacy |
| `/terms/`, `/<code>/terms/` | Terms of use |
| `/vs/sl-live-stream/` | Hallstream vs SL Live Stream, English only |
| `/404.html`, `/<code>/404/` | Not found |

The "Hallstream vs …" template (`src/views/Vs.astro`) is built but not routed. `docs/vs-pages.md` says how to add one.

## Licence

The site's code is MIT. The copy, the screenshots, the share images and the Hallstream brand are all rights reserved. Archivo is under the SIL Open Font License (`public/fonts/OFL.txt`), and the photos keep the Unsplash Licence (`docs/image-credits.md`). [`LICENSE`](LICENSE) says which files fall where. The app itself is AGPL-3.0-or-later.
