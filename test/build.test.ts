// Builds the site three times: as it is (the latest release of
// kauredo/hallstream, or none), with test/fixtures/release.json standing in
// for a Windows-only release, and with test/fixtures/release-mac-linux.json
// standing in for one that also carries the macOS and Linux files. Then it
// checks the HTML. Slow, so it runs only under `npm run test:build`.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { runInNewContext } from "node:vm";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { RELEASES_URL } from "../src/utils/fallback.ts";
import { formatFileSize } from "../src/utils/platform.ts";
import { htmlLang, langs, langsOf, ogLocale, path, prefixed, routes, type Lang, type RouteId } from "../src/i18n/routes.ts";
import { pageDates } from "../src/data/pageDates.ts";

const enabled = process.env.HALLSTREAM_BUILD_TESTS === "1";
const root = fileURLToPath(new URL("..", import.meta.url));
const fixture = join(root, "test/fixtures/release.json");
const release = JSON.parse(readFileSync(fixture, "utf8"));
const zipUrl: string = release.platforms[0].url;
const zipSize: number = release.platforms[0].size;
const allFixture = join(root, "test/fixtures/release-mac-linux.json");
const all = JSON.parse(readFileSync(allFixture, "utf8"));
const allUrl = (platform: string): string => all.platforms.find((p: { platform: string }) => p.platform === platform).url;
const strings = Object.fromEntries(
  langs.map((l) => [l, JSON.parse(readFileSync(join(root, `src/i18n/${l}.json`), "utf8"))]),
) as Record<Lang, any>;
// The built file for a page in a language. The English 404 is Vercel's 404.html.
const fileOf = (id: RouteId, lang: Lang) =>
  id === "notFound" && lang === "en" ? "404.html" : `${path(id, lang).slice(1)}index.html`;
const homes = langs.map((l) => [l, fileOf("home", l)] as const);

const out = { plain: "", release: "", all: "" };

function build(dir: string, env: NodeJS.ProcessEnv) {
  execFileSync(process.execPath, [join(root, "node_modules/astro/bin/astro.mjs"), "build", "--outDir", dir], {
    cwd: root,
    env,
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024,
  });
}

let tmp = "";
after(() => {
  if (tmp) rmSync(tmp, { recursive: true, force: true });
});

before(() => {
  if (!enabled) return;
  tmp = mkdtempSync(join(tmpdir(), "hallstream-build-"));
  out.plain = join(tmp, "plain");
  out.release = join(tmp, "release");
  out.all = join(tmp, "all");
  const { HALLSTREAM_RELEASE_FIXTURE: _, ...plainEnv } = process.env;
  build(out.plain, plainEnv);
  build(out.release, { ...process.env, HALLSTREAM_RELEASE_FIXTURE: fixture });
  build(out.all, { ...process.env, HALLSTREAM_RELEASE_FIXTURE: allFixture });
});

// Astro escapes text and attribute values the same way.
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const count = (html: string, s: string) => html.split(s).length - 1;
const read = (dir: string, file: string) => readFileSync(join(dir, file), "utf8");

function buttons(html: string) {
  const found = [...html.matchAll(/<a class="btn[^"]*" href="([^"]*)">([\s\S]*?)<\/a>\s*<p class="dl-note">([^<]*)<\/p>/g)];
  return found.map(([, href, inner, note]) => ({ href, label: inner.replace(/<[\s\S]*?>/g, "").trim(), note }));
}

function software(html: string) {
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    const data = JSON.parse(json);
    const app = (data["@graph"] ?? [data]).find((n: { "@type"?: string }) => n["@type"] === "SoftwareApplication");
    if (app) return app;
  }
  assert.fail("no SoftwareApplication JSON-LD");
}

function pages(dir: string): string[] {
  const found: string[] = [];
  const walk = (d: string) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name === "index.html") found.push(p);
    }
  };
  walk(dir);
  return found;
}

const opts = { skip: enabled ? false : "set HALLSTREAM_BUILD_TESTS=1 (npm run test:build)" };

for (const [lang, file] of homes) {
  const s = strings[lang].common.download;

  test(`release: ${file} links the zip and names the version and size`, opts, () => {
    const html = read(out.release, file);
    const found = buttons(html);
    assert.ok(found.length > 0, "no download button");
    for (const b of found) {
      assert.equal(b.href, zipUrl);
      assert.equal(b.label, esc(s.button));
      assert.ok(b.note.includes(release.version), `note lacks the version: ${b.note}`);
      assert.ok(b.note.includes(formatFileSize(zipSize)), `note lacks the size: ${b.note}`);
    }
    assert.equal(count(html, esc(s.smartScreen)), found.length);
    assert.equal(count(html, esc(s.notWindows)), found.length);
    assert.equal(count(html, esc(s.follow)), 0);
    // A Windows-only release offers no other system.
    assert.equal(count(html, "data-os-link=\""), 0);
    assert.equal(count(html, esc(s.later)), 0);
    assert.equal(count(html, esc(s.macos.button)), 0);
    const app = software(html);
    assert.equal(app.softwareVersion, release.version);
    assert.equal(app.downloadUrl, zipUrl);
    assert.equal(app.operatingSystem, "Windows");
  });

  test(`mac and linux: ${file} has a button per system, Windows shown first`, opts, () => {
    const html = read(out.all, file);
    const found = buttons(html);
    const gets = found.length / 3;
    assert.ok(gets >= 1 && Number.isInteger(gets), `expected three buttons per download, got ${found.length}`);
    for (let i = 0; i < gets; i++) {
      const [win, mac, linux] = found.slice(i * 3, i * 3 + 3);
      assert.deepEqual([win.href, mac.href, linux.href], [allUrl("windows"), allUrl("macos"), allUrl("linux")]);
      assert.deepEqual([win.label, mac.label, linux.label], [esc(s.button), esc(s.macos.button), esc(s.linux.button)]);
      assert.ok(mac.note.includes(formatFileSize(all.platforms[1].size)), `Mac note lacks its size: ${mac.note}`);
      assert.ok(linux.note.includes(formatFileSize(all.platforms[2].size)), `Linux note lacks its size: ${linux.note}`);
    }
    // The macOS and Linux blocks wait for the script; Windows shows without it.
    assert.equal(count(html, '<div data-os="windows">'), gets);
    assert.equal(count(html, '<div data-os="macos" hidden>'), gets);
    assert.equal(count(html, '<div data-os="linux" hidden>'), gets);
    assert.equal(count(html, esc(s.macos.needs)), gets);
    assert.equal(count(html, esc(s.linux.needs)), gets);
    assert.equal(count(html, esc(s.later)), gets * 2);
    assert.equal(count(html, esc(s.notWindows)), 0);
    for (const os of ["macos", "linux"]) {
      assert.equal(count(html, `href="${allUrl(os)}" data-os-link="${os}">`), gets, `${os} link under "Also for"`);
    }
    assert.equal(count(html, `href="${allUrl("windows")}" data-os-link="windows" hidden>`), gets);
    const app = software(html);
    assert.equal(app.softwareVersion, all.version);
    assert.equal(app.downloadUrl, allUrl("windows"));
    assert.equal(app.operatingSystem, "Windows, macOS, Linux");
  });

  test(`no release: ${file} follows the releases page`, opts, (t) => {
    const html = read(out.plain, file);
    const app = software(html);
    if (app.softwareVersion) return t.skip(`the build found release ${app.softwareVersion}`);
    const found = buttons(html);
    assert.ok(found.length > 0, "no download button");
    for (const b of found) {
      assert.equal(b.href, RELEASES_URL);
      assert.equal(b.label, esc(s.follow));
      assert.equal(b.note, esc(s.none));
    }
    assert.equal(count(html, esc(s.smartScreen)), 0);
    // One note under each button: the not-Windows line waits for a release.
    assert.equal(count(html, esc(s.notWindows)), 0);
  });

  for (const build of ["plain", "release"] as const) {
    test(`${build}: ${file} has five looks in the panel's order, Cor do Clube pressed and on screen`, opts, () => {
      const html = read(out[build], file);
      // The Portuguese page shows the app in Portuguese, every other language in English (public/images/en/).
      const dir = lang === "pt" ? "/images" : "/images/en";
      assert.match(html, /<ul class="looks"[^>]*\shidden>/);
      const looks = [...html.matchAll(/<button class="look"[^>]*>/g)].map(([tag]) => tag);
      assert.equal(looks.length, 5);
      const files = looks.map((tag) => tag.match(new RegExp(`data-src="${dir}/onair-([^".]+)\\.jpg"`))?.[1]);
      assert.deepEqual(files, ["classico", "lombada", "cor-final", "placa", "pavilhao"]);
      const pressed = looks.filter((tag) => tag.includes('aria-pressed="true"'));
      assert.equal(pressed.length, 1);
      assert.ok(pressed[0].includes(`data-src="${dir}/onair-cor-final.jpg"`), "Cor do Clube is not the default");
      const src = pressed[0].match(/data-src="([^"]+)"/)?.[1];
      const screen = html.match(/<img id="screen"[^>]*\ssrc="([^"]+)"/)?.[1];
      assert.ok(src, "pressed look has no data-src");
      assert.equal(screen, src);
      const phone = pressed[0].match(/data-phone="([^"]+)"/)?.[1];
      assert.equal(html.match(/<source id="screen-phone"[^>]*\ssrcset="([^"]+)"/)?.[1], phone);
    });
  }
}

for (const build of ["plain", "release", "all"] as const) {
  test(`${build}: every page has one h1, one main#main and unique ids`, opts, () => {
    for (const file of pages(out[build])) {
      const html = readFileSync(file, "utf8");
      assert.equal(count(html, "<h1"), 1, `${file}: h1 count`);
      assert.equal(count(html, "<main"), 1, `${file}: main count`);
      assert.equal(count(html, '<main id="main"'), 1, `${file}: main is not #main`);
      const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
      const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
      assert.deepEqual(dupes, [], `${file}: duplicate ids`);
    }
  });

  test(`${build}: the root 404 swaps in each language's 404 under its /<code>/`, opts, () => {
    const html = read(out[build], "404.html");
    const list = html.match(/const prefixed = (\[[^\]]*\]);/)?.[1];
    assert.ok(list, "the root 404 has no language list");
    assert.deepEqual(JSON.parse(list), prefixed);
    assert.match(html, /fetch\("\/" \+ code \+ "\/404\/"\)/);
    for (const lang of prefixed) {
      assert.match(read(out[build], fileOf("notFound", lang)), new RegExp(`<html lang="${htmlLang[lang]}"`), lang);
    }
  });

  test(`${build}: internal links resolve`, opts, () => {
    try {
      execFileSync(process.execPath, [join(root, "scripts/check-links.mjs"), out[build]], { cwd: root, stdio: "pipe" });
    } catch (error: any) {
      assert.fail(String(error.stdout));
    }
  });
}

// Per-page SEO and AEO: one build is enough, the pages differ only in the download.
const site = "https://hallstream.com";
const abs = (p: string) => `${site}${p}`;
const titles: Record<RouteId, (s: any) => [string, string] | null> = {
  home: (s) => [s.home.title, s.home.description],
  consoles: (s) => [s.consoles.title, s.consoles.description],
  stramatelObs: (s) => [s.stramatel.title, s.stramatel.description],
  scoreYoutube: (s) => [s.youtube.title, s.youtube.description],
  daktronicsObs: (s) => [s.daktronics.title, s.daktronics.description],
  privacy: (s) => [`${s.privacy.title} | Hallstream`, s.privacy.description],
  terms: (s) => [`${s.terms.title} | Hallstream`, s.terms.description],
  notFound: (s) => [`${s.notFound.title} | Hallstream`, s.notFound.description],
  // English only, with its title in the template.
  vsSlLiveStream: () => null,
};
const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
const tags = (html: string, re: RegExp) => [...html.matchAll(re)].map(([tag]) => tag);
const graph = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(([, json]) => {
    const data = JSON.parse(json);
    return data["@graph"] ?? [data];
  });

for (const id of Object.keys(routes) as RouteId[]) {
  for (const lang of langsOf(id)) {
    const file = fileOf(id, lang);
    test(`seo: ${file} has its language, canonical, hreflang, og:locale and JSON-LD`, opts, () => {
      const html = read(out.plain, file);
      const here = path(id, lang);
      const indexed = routes[id].indexed;
      assert.match(html, new RegExp(`<html lang="${htmlLang[lang]}"`));

      const copy = titles[id](strings[lang]);
      if (copy) {
        assert.equal(html.match(/<title>([^<]*)<\/title>/)?.[1], esc(copy[0]));
        assert.equal(attr(tags(html, /<meta name="description"[^>]*>/g)[0] ?? "", "content"), esc(copy[1]));
      }

      const canonical = tags(html, /<link rel="canonical"[^>]*>/g);
      const alternates = tags(html, /<link rel="alternate"[^>]*>/g).map((t) => [attr(t, "hreflang"), attr(t, "href")]);
      if (indexed) {
        assert.deepEqual(canonical.map((t) => attr(t, "href")), [abs(here)]);
        const want = [...langsOf(id).map((l) => [htmlLang[l], abs(path(id, l))]), ["x-default", abs(path(id, "en"))]];
        assert.deepEqual(alternates, want);
        assert.ok(pageDates[here], `${here} is missing from pageDates`);
      } else {
        assert.deepEqual(canonical, []);
        assert.deepEqual(alternates, []);
      }

      const locale = tags(html, /<meta property="og:locale"[^>]*>/g).map((t) => attr(t, "content"));
      const others = tags(html, /<meta property="og:locale:alternate"[^>]*>/g).map((t) => attr(t, "content"));
      assert.deepEqual(locale, [ogLocale[lang]]);
      assert.deepEqual(others, langsOf(id).filter((l) => l !== lang).map((l) => ogLocale[l]));

      // The share image is the page's own when rendered, else the English one.
      const image = attr(tags(html, /<meta property="og:image"[^>]*>/g)[0] ?? "", "content") ?? "";
      const page = id === "vsSlLiveStream" ? "vs-sl-live-stream" : id === "consoles" ? "consoles" : id === "stramatelObs" ? "stramatel" : id === "scoreYoutube" ? "youtube" : id === "daktronicsObs" ? "daktronics" : "home";
      const own = `${page}-${lang}.png`;
      assert.equal(image, abs(`/og/${existsSync(join(root, "public/og", own)) ? own : `${page}-en.png`}`));

      const nodes = graph(html);
      const website = nodes.find((n) => n["@type"] === "WebSite");
      assert.deepEqual(website?.inLanguage, langs.map((l) => htmlLang[l]));
      if (indexed) {
        const webPage = nodes.find((n) => n["@type"] === "WebPage");
        assert.equal(webPage?.inLanguage, htmlLang[lang]);
        assert.equal(webPage?.url, abs(here));
      }
      if (id === "consoles" || id === "stramatelObs" || id === "scoreYoutube" || id === "daktronicsObs") assert.equal(nodes.find((n) => n["@type"] === "TechArticle")?.inLanguage, htmlLang[lang]);
      if (id === "home") assert.deepEqual(software(html).inLanguage, langs.map((l) => htmlLang[l]));
    });
  }
}

test("guide: every in-page link lands on an id, in every language", opts, () => {
  for (const lang of langsOf("stramatelObs")) {
    const html = read(out.plain, fileOf("stramatelObs", lang));
    const links = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
    assert.ok(links.includes("fix-score"), lang);
    for (const id of links) assert.ok(html.includes(`id="${id}"`), `${lang} #${id}`);
  }
});

// A new install is in Portuguese, so the other languages are told to change it
// before any step that names a button.
test("guide: every setup list changes the app’s language right after opening it", opts, () => {
  for (const id of ["stramatelObs", "scoreYoutube", "daktronicsObs"] as RouteId[]) {
    for (const lang of langsOf(id)) {
      const html = read(out.plain, fileOf(id, lang));
      const list = html.match(/<ol class="steps"[^>]*>([\s\S]*?)<\/ol>/)?.[1] ?? "";
      const steps = list.split(/<li[ >]/).slice(1);
      const { language } = strings[lang].youtube;
      if (lang === "pt") {
        assert.equal(language, "");
        assert.ok(!list.includes("Idioma"), `${id}: a language step in Portuguese`);
      } else {
        assert.ok(language && steps[4]?.includes(language), `${id} ${lang}: no language step after unzip`);
      }
    }
  }
});

// The app runs on OBS 31, but DroidCam's Windows plugin asks for 32.
test("every page that sets up a DroidCam camera names OBS 32 for Windows, in every language", opts, () => {
  const missing = (["home", "stramatelObs", "scoreYoutube", "daktronicsObs"] as RouteId[]).flatMap((id) =>
    langsOf(id).filter((lang) => !read(out.plain, fileOf(id, lang)).includes("OBS 32")).map((lang) => `${id} ${lang}`),
  );
  assert.deepEqual(missing, []);
});

test("seo: the language switch links every language, marks the current one, and lists all names in the footer", opts, () => {
  for (const id of ["home", "consoles", "stramatelObs", "scoreYoutube", "daktronicsObs", "vsSlLiveStream"] as RouteId[]) {
    for (const lang of langsOf(id)) {
      const html = read(out.plain, fileOf(id, lang));
      const menu = html.match(/<details class="langmenu">([\s\S]*?)<\/details>/)?.[1];
      const footer = html.match(/<footer[\s\S]*?<\/footer>/)?.[0];
      assert.ok(menu && footer, `${id} ${lang}: no menu or footer`);
      for (const block of [menu, footer]) {
        const links = tags(block, /<a [^>]*hreflang="[^"]*"[^>]*>/g).filter((t) => !t.includes("/vs/sl-live-stream/"));
        const current = tags(block, /<span[^>]*aria-current="page"[^>]*>/g);
        assert.equal(current.length, 1, `${id} ${lang}: one current language`);
        assert.equal(attr(current[0], "lang"), htmlLang[lang]);
        const linked = links.map((t) => attr(t, "hreflang"));
        assert.deepEqual(linked, langs.filter((l) => l !== lang).map((l) => htmlLang[l]), `${id} ${lang}`);
        for (const t of links) assert.equal(attr(t, "lang"), attr(t, "hreflang"));
        for (const l of langs) assert.ok(block.includes(`>${esc(strings[l].common.lang.name)}<`), `${id} ${lang}: no ${l} name`);
      }
      // A page in one language sends the switch to each language's home.
      const target = (l: Lang) => (langsOf(id).includes(l) ? path(id, l) : path("home", l));
      for (const l of langs.filter((l) => l !== lang)) {
        assert.ok(menu.includes(`href="${target(l)}" lang="${htmlLang[l]}"`), `${id} ${lang}: menu link to ${l}`);
      }
    }
  }
});

test("seo: the sitemap lists every indexed page with its dates and the alternates of its languages", opts, () => {
  const xml = read(out.plain, "sitemap-0.xml");
  const entries = new Map(
    [...xml.matchAll(/<url><loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)].map(([, loc, rest]) => [
      loc,
      {
        lastmod: rest.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1] ?? "",
        alternates: [...rest.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map(([, h, href]) => `${h} ${href}`).sort(),
      },
    ]),
  );
  let expected = 0;
  for (const id of Object.keys(routes) as RouteId[]) {
    if (!routes[id].indexed) continue;
    for (const lang of langsOf(id)) {
      expected++;
      const here = path(id, lang);
      const entry = entries.get(abs(here));
      assert.ok(entry, `${here} is not in the sitemap`);
      assert.ok(entry.lastmod.startsWith(pageDates[here].modified), `${here}: lastmod ${entry.lastmod}`);
      const want = langsOf(id).length > 1 ? langsOf(id).map((l) => `${htmlLang[l]} ${abs(path(id, l))}`).sort() : [];
      if (want.length) assert.deepEqual(entry.alternates, want, here);
    }
  }
  assert.equal(entries.size, expected, "the sitemap has pages that routes.ts does not list");
});

// The download button's click handler is a separate module, so it only reaches
// gtag through window.
test("analytics: the head script leaves gtag on window for the download button", opts, () => {
  const html = read(out.plain, "index.html");
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s.includes("function gtag"));
  assert.ok(script, "no gtag script");
  const window: any = { document: { readyState: "loading" }, addEventListener: () => {} };
  window.window = window;
  runInNewContext(script, window);
  // The page never loads here, so gtag.js isn't fetched and nothing is sent.
  assert.equal(typeof window.gtag, "function");
  window.gtag("event", "download", { platform: "macos" });
  assert.deepEqual([...window.dataLayer.at(-1)].slice(0, 2), ["event", "download"]);
});
