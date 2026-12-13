import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// BaseLayout loads gtag.js from googletagmanager.com, and gtag sends its hits to
// *.google-analytics.com (region1 and the like). Google's CSP guide, "Google Analytics
// without any Ads features": https://developers.google.com/tag-platform/security/guides/csp
const config = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
const csp: string = config.headers
  .flatMap((h: { headers: { key: string; value: string }[] }) => h.headers)
  .find((h: { key: string }) => h.key === "Content-Security-Policy").value;

function directive(name: string): string[] {
  const part = csp.split(";").map((p) => p.trim()).find((p) => p.startsWith(`${name} `));
  assert.ok(part, `CSP has no ${name}`);
  return part.split(/\s+/).slice(1);
}

// CSP3 host matching: "*.example.com" matches any depth of subdomain.
function allows(sources: string[], url: string): boolean {
  const { protocol, host } = new URL(url);
  return sources.some((src) => {
    if (!src.startsWith(`${protocol}//`)) return false;
    const pattern = src.slice(protocol.length + 2);
    return pattern.startsWith("*.") ? host.endsWith(pattern.slice(1)) : host === pattern;
  });
}

test("CSP lets gtag.js load", () => {
  assert.equal(csp.includes("script-src-elem"), false, "script-src-elem would override script-src");
  assert.ok(allows(directive("script-src"), "https://www.googletagmanager.com/gtag/js?id=G-X"));
});

test("CSP lets gtag send hits to Google Analytics", () => {
  for (const url of [
    "https://www.google-analytics.com/g/collect",
    "https://region1.google-analytics.com/g/collect",
    "https://region1.analytics.google.com/g/collect",
    "https://www.googletagmanager.com/td",
  ]) {
    assert.ok(allows(directive("connect-src"), url), `connect-src blocks ${url}`);
  }
  for (const url of ["https://www.google-analytics.com/g/collect", "https://www.googletagmanager.com/a"]) {
    assert.ok(allows(directive("img-src"), url), `img-src blocks ${url}`);
  }
});
