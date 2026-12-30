// The stored pages for crawlers (apps/web/app/stored-pages) hang on two twin lists: `matcher` in middleware.ts (who
// skips our code) and storedPageRewrites in next.config.js (who gets a stored page). A request that skips the
// middleware and gets no stored page is a 404, so both are run here through Next's own matching code.
//
//   npm test

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { unstable_doesMiddlewareMatch, unstable_getResponseFromNextConfig, getRewrittenUrl } = require("next/experimental/testing/server");
const nextConfig = require("../apps/web/next.config.js");
const web = (path) => new URL(`../apps/web/${path}`, import.meta.url);

// Read as text: importing middleware.ts would need its whole tree. Next itself requires this block to be a plain literal.
const middlewareSource = readFileSync(web("middleware.ts"), "utf8");
const config = Function(`return ${middlewareSource.slice(middlewareSource.indexOf("export const config = ") + "export const config = ".length).replace(/;\s*$/, "")}`)();
const locales = JSON.parse(readFileSync(web("i18n/routing.ts"), "utf8").match(/locales: (\[.*?\])/)[1]);
const prefixes = locales.filter((l) => l !== "en");

const HOST = "joincandid.co";
const runsMiddleware = (path, { host = HOST, headers = {}, cookies } = {}) =>
  unstable_doesMiddlewareMatch({ config, nextConfig: {}, url: path, headers: { host, ...headers }, cookies });
async function storedAt(path, { host = HOST, headers = {}, cookies } = {}) {
  const res = await unstable_getResponseFromNextConfig({ url: `https://${host}${path}`, nextConfig, headers: { host, ...headers }, cookies });
  const url = getRewrittenUrl(res);
  return url?.includes("/stored-pages") ? new URL(url).pathname : null;
}

const PAGES = ["", "/teach", "/youtube-videos", "/privacy", "/terms", "/tutor/korean-mia", "/lesson/02fda8b2-ab9a-4be3-ba60-7dfa4e3a745a"];
const STORED = [
  ...PAGES.map((p) => [p || "/", `/stored-pages/en${p}`]),
  ...prefixes.flatMap((l) => PAGES.map((p) => [`/${l}${p}`, `/stored-pages/${l}${p}`])),
  ["/ko/company-info", "/stored-pages/ko/company-info"],
];
// Everything else that must keep going through middleware, whoever asks.
const NOT_STORED = [
  "/download", "/download/korean-mia", "/ko/download", "/qr", "/qr/korean-mia", "/redirects/mia", "/news", "/mia", "/ko/mia",
  "/mia/abc123", "/creator-guide", "/ko/creator-guide", "/classic", "/ja/classic", "/invite/mia", "/company-info", "/ja/company-info",
  "/tutor", "/ko/tutor", "/tutor/korean-mia/opengraph-image", "/tutor/a/b", "/teachers", "/kong", "/ko/teach/x",
  "/lesson", "/lesson/a/b", "/lesson/a.b", "/ko/lesson", "/videos", "/videos/x", "/desktop", "/extension/sign-in", "/g/x/y",
  "/stored-pages", "/stored-pages/en", "/stored-pages/en/teach", "/stored-pages/ko/lesson/x",
];
// Never through middleware, before or after the stored pages.
const NO_MIDDLEWARE = ["/api/indexnow", "/_next/static/x.js", "/lx/e", "/robots.txt", "/sitemap.xml", "/tutor/a.b", "/lesson/x/opengraph-image"];

const VISITORS = {
  "a browser": { headers: { "accept-language": "en-US,en;q=0.9" } },
  "a browser with our cookie": { headers: { "accept-language": "ko" }, cookies: { candid_did: "x" } },
  "our cookie alone": { cookies: { candid_did: "x" } },
  "a language header that names none": { headers: { "accept-language": "*" } },
  "a crawler on candidtutors.co": { host: "candidtutors.co" },
  "a crawler on www": { host: "www.joincandid.co" },
  "a crawler on a tutor's domain": { host: "withmia.com" },
};

test("a crawler gets the stored page and skips middleware", async () => {
  for (const [path, stored] of STORED) {
    assert.equal(await storedAt(path), stored, path);
    assert.equal(runsMiddleware(path), false, `${path} still runs middleware`);
  }
});

test("everyone else runs middleware and never gets a stored page", async () => {
  for (const [who, visitor] of Object.entries(VISITORS)) {
    for (const [path] of STORED) {
      assert.equal(await storedAt(path, visitor), null, `${who}: ${path} got the stored page`);
      assert.equal(runsMiddleware(path, visitor), true, `${who}: ${path} skipped middleware`);
    }
  }
});

test("every other address is as it was, crawler or not", async () => {
  for (const visitor of [{}, ...Object.values(VISITORS)]) {
    for (const path of [...NOT_STORED, ...NO_MIDDLEWARE]) {
      assert.equal(await storedAt(path, visitor), null, path);
      assert.equal(runsMiddleware(path, visitor), NOT_STORED.includes(path), path);
    }
  }
});

test("the middleware 404s the stored pages' own address", () => {
  assert.match(middlewareSource, /pathname === "\/stored-pages" \|\| pathname\.startsWith\("\/stored-pages\/"\)/);
});

test("every stored address has a page, kept as long as lib/stored-page says", () => {
  const dir = "app/stored-pages/[locale]";
  for (const page of ["(site)", "(site)/teach", "(site)/youtube-videos", "(site)/privacy", "(site)/terms", "(site)/company-info", "(site)/tutor/[slug]", "lesson/[id]"]) {
    assert.ok(existsSync(web(`${dir}/${page}/page.tsx`)), page);
  }
  const seconds = readFileSync(web("lib/stored-page.ts"), "utf8").match(/STORED_PAGE_SECONDS = (\d+)/)[1];
  for (const layout of ["(site)/layout.tsx", "lesson/layout.tsx"]) {
    assert.match(readFileSync(web(`${dir}/${layout}`), "utf8"), new RegExp(`export const revalidate = ${seconds};`), layout);
  }
});
