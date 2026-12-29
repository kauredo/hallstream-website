import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pageDates } from "./pageDates.ts";
import { langs, langsOf, path, routes, type RouteId } from "../i18n/routes.ts";
import { jsonLd } from "../utils/jsonLd.ts";
import { maker } from "./links.ts";

test("every indexable route has dates, in every language it exists in", () => {
  for (const id of Object.keys(routes) as RouteId[]) {
    if (!routes[id].indexed) continue;
    for (const lang of langsOf(id)) {
      assert.ok(pageDates[path(id, lang)], `${path(id, lang)} is missing from pageDates`);
    }
  }
});

test("pageDates names no page that is not built", () => {
  const built = new Set((Object.keys(routes) as RouteId[]).flatMap((id) => langsOf(id).map((l) => path(id, l))));
  for (const p of Object.keys(pageDates)) assert.ok(built.has(p), `${p} is not a page`);
});

test("English and Portuguese keep their URLs, the other languages sit under /<code>/", () => {
  assert.equal(path("home", "en"), "/");
  assert.equal(path("home", "pt"), "/pt/");
  assert.equal(path("consoles", "pt"), "/pt/guides/supported-consoles/");
  assert.equal(path("consoles", "sr"), "/sr/guides/supported-consoles/");
  assert.equal(path("notFound", "el"), "/el/404/");
  for (const lang of langs) assert.equal(path("vsSlLiveStream", lang), "/vs/sl-live-stream/");
  assert.deepEqual(langsOf("vsSlLiveStream"), ["en"]);
});

test("dates are ISO days and modified is not before published", () => {
  for (const [path, { published, modified }] of Object.entries(pageDates)) {
    assert.match(published, /^\d{4}-\d{2}-\d{2}$/, path);
    assert.match(modified, /^\d{4}-\d{2}-\d{2}$/, path);
    assert.ok(modified >= published, path);
  }
});

test("jsonLd cannot close the script tag", () => {
  const out = jsonLd({ v: "</script><script>alert(1)</script>" });
  assert.ok(!out.includes("<"));
  assert.deepEqual(JSON.parse(out), { v: "</script><script>alert(1)</script>" });
});

test("every cross-link carries the utm parameters", () => {
  for (const { href } of maker) {
    const url = new URL(href);
    assert.equal(url.searchParams.get("utm_source"), "hallstream", href);
    assert.equal(url.searchParams.get("utm_medium"), "website", href);
    assert.equal(url.searchParams.get("utm_campaign"), "cross-link", href);
  }
});

const load = (lang: string) =>
  JSON.parse(readFileSync(new URL(`../i18n/${lang}.json`, import.meta.url), "utf8"));
const keys = (o: any, prefix = ""): string[] =>
  Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === "object" ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );

test("every language has a catalog with exactly en.json's keys", () => {
  const en = keys(load("en")).sort();
  for (const lang of langs) assert.deepEqual(keys(load(lang)).sort(), en, `${lang}.json`);
});

// ScoreOnYoutube.astro and DaktronicsObs.astro pick these by position, and
// StramatelObs.astro puts the language step after the unzip one.
test("the Stramatel steps the two guides rely on are where they expect them", () => {
  const { stramatel, youtube, consoles } = load("en");
  assert.equal(stramatel.once.length, 9);
  assert.equal(stramatel.once[3].length, 3);
  assert.equal(stramatel.once[8].length, 2);
  assert.equal(stramatel.game.length, 7);
  assert.equal(stramatel.need.length, 4);
  assert.equal(stramatel.trouble.length, 5);
  assert.equal(youtube.need.length, 7);
  assert.equal(youtube.sports.length, consoles.sportsRows.length);
});

// A wrong pin or port sends someone to buy the wrong cable.
test("every language gives the Daktronics port, pins and speed as the app has them", () => {
  for (const lang of langs) {
    const need: string[] = load(lang).daktronics.need;
    assert.match(need[0], /J6 .{1,2}MAIN PORT/, lang);
    assert.match(need[0], /\b25\b/, lang);
    assert.match(need[1], /9.+25/, lang);
    assert.deepEqual(need[2].match(/\d+/g)?.filter((n) => n !== "232").map(Number), [3, 7, 22, 7, 19200], lang);
  }
});

test("each catalog names its own language, and no two share a name or label", () => {
  const own = langs.map((lang) => load(lang).common.lang);
  for (const [i, l] of own.entries()) {
    assert.ok(l.name && l.short && l.label, `${langs[i]}.json: common.lang is incomplete`);
  }
  assert.equal(new Set(own.map((l) => l.name)).size, langs.length, "two catalogs share a language name");
  assert.equal(new Set(own.map((l) => l.short)).size, langs.length, "two catalogs share a short label");
});

test("no string has an em dash", () => {
  for (const lang of langs) {
    assert.ok(!JSON.stringify(load(lang)).includes("—"), `${lang}.json has an em dash`);
  }
});

const strings = (o: any): string[] =>
  typeof o === "string" ? [o] : Object.values(o).flatMap(strings);

test("no string has a straight quote or apostrophe", () => {
  for (const lang of langs) {
    for (const s of strings(load(lang))) {
      assert.ok(!/['"]/.test(s), `${lang}.json: ${s}`);
    }
  }
});
