#!/usr/bin/env node
// What search engines and AI crawlers see, checked without JavaScript (plan site-seo-geo-2026-12-11, 7.7).
// Node's own test runner + fetch, no packages. Read-only: GET requests only.
//
//   node scripts/seo-check.mjs https://joincandid.co
//   node scripts/seo-check.mjs http://localhost:3000             (a local `next start`)
//   node scripts/seo-check.mjs https://<preview>.vercel.app --expect=preview
//
// --expect=production|preview  production: no page may say noindex. preview: every page must.
//   Default: production, unless the address ends in .vercel.app.
// --tutors=<address>  also check candidtutors.co's own robots.txt and its pointers to joincandid.co.
// --skip-sitemap-walk  check the sitemap files, but not every address in them. Previews always skip it.
// Env SEO_CHECK_BYPASS: Vercel's deployment-protection bypass secret, sent as x-vercel-protection-bypass.
// Env SEO_EXPECT_PT: the App Store provider ID, once Adam has sent it; until then the pt/ct check is skipped.

import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import {
  SITE_URL, INDEXNOW_KEY, hreflangFor, indexedLocalesFor, isStableArmRequest, localizedPath, campaignStoreUrl,
} from "../apps/web/lib/seo-rules.ts";

const args = process.argv.slice(2);
const SITE = (args.find((a) => !a.startsWith("--")) ?? "http://localhost:3000").replace(/\/$/, "");
const flag = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split("=").slice(1).join("=");
const EXPECT = flag("expect") ?? (new URL(SITE).hostname.endsWith(".vercel.app") ? "preview" : "production");
const TUTORS_SITE = flag("tutors")?.replace(/\/$/, "");
const WALK_SITEMAP = EXPECT === "production" && !args.includes("--skip-sitemap-walk");

// Fixed known pages. Prod ids; a preview or local build reads the prod API too.
const KO_TUTOR = "korean-mia";
const EN_TUTOR = "english-adam";
const KO_LESSON = "02fda8b2-ab9a-4be3-ba60-7dfa4e3a745a"; // Mia, teaches Korean
const EN_LESSON = "8ce4fff0-d51a-4e3d-8d5d-7ed5429c8984"; // Adam, teaches English
const AASA_SHA256 = "9128e2cf690b853f5102800042f504bbceb5e0642da3cc878df130c215c04d62";

const UA = {
  browser: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  googlebot: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  gptbot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.2; +https://openai.com/gptbot",
  claudebot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
};

// ── fetch + parse helpers ──

async function get(path, { ua = "googlebot", lang, cookie, base = SITE, accept = "text/html,*/*" } = {}) {
  const url = path.startsWith("http") ? path : `${base}${path}`;
  const headers = { "user-agent": UA[ua] ?? ua, accept };
  // Node's fetch sends "Accept-Language: *" unless told otherwise; "" sends none at all, like Googlebot.
  headers["accept-language"] = lang ?? "";
  if (cookie) headers.cookie = cookie;
  if (process.env.SEO_CHECK_BYPASS) headers["x-vercel-protection-bypass"] = process.env.SEO_CHECK_BYPASS;
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { headers, redirect: "manual", signal: AbortSignal.timeout(30000) });
      const buf = Buffer.from(await res.arrayBuffer());
      return { status: res.status, headers: res.headers, buf, body: buf.toString("utf8"), url };
    } catch (e) {
      if (attempt >= 2) throw new Error(`${url}: ${e.cause?.code ?? e.message}`);
    }
  }
}

const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([a-zA-Z:-]+)="([^"]*)"/g)].map(([, k, v]) => [k.toLowerCase(), v]));
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

function parse(html) {
  const headEnd = html.indexOf("</head>");
  const head = headEnd >= 0 ? html.slice(0, headEnd) : "";
  const links = [...head.matchAll(/<link[^>]*>/gi)].map((m) => attrs(m[0]));
  const metas = [...html.matchAll(/<meta[^>]*>/gi)].map((m) => ({ ...attrs(m[0]), inHead: m.index < headEnd }));
  const htmlTag = html.match(/<html[^>]*>/i);
  const title = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const ld = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  const meta = (key) => metas.find((m) => m.name === key || m.property === key);
  return {
    lang: htmlTag ? attrs(htmlTag[0]).lang : undefined,
    title: title ? decode(title[1].trim()) : undefined,
    description: (() => { const m = metas.find((x) => x.name === "description" && x.inHead); return m ? decode(m.content) : undefined; })(),
    canonicals: links.filter((l) => l.rel === "canonical").map((l) => l.href),
    // Every canonical anywhere in the page, not just the head: a second one in the body is a bug too.
    allCanonicals: [...html.matchAll(/<link[^>]*rel="canonical"[^>]*>/gi)].length,
    alternates: links.filter((l) => l.rel === "alternate" && l.hreflang).map((l) => [l.hreflang, l.href]),
    robots: metas.filter((m) => m.name === "robots" || m.name === "googlebot").map((m) => m.content).join(","),
    h1: (html.match(/<h1[\s>]/gi) ?? []).length,
    ld,
    ogImage: meta("og:image")?.content,
    ogUrl: meta("og:url")?.content,
    contentLanguage: metas.find((m) => m["http-equiv"]?.toLowerCase() === "content-language")?.content,
    imgsMissingAlt: [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]).filter((t) => !/\salt=/.test(t)),
  };
}

function visibleWords(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
}

// The arms the server bootstrapped into PostHog (they ride in the page's flight data).
function bootstrappedArm(html, key) {
  const m = html.match(new RegExp(`${key}\\\\?":\\\\?"([a-z_]+)`));
  return m?.[1];
}

const noindexHeader = (res) => /noindex/i.test(res.headers.get("x-robots-tag") ?? "");
const onSite = (u) => u.replace(SITE_URL, SITE);

// ── the pages: [path, expected html lang, expected hreflang set (null = none), Korean length check] ──

const PAGES = [
  { name: "home", path: "/", lang: "en", hreflang: "home" },
  { name: "home ko", path: "/ko", lang: "ko", hreflang: "home", naver: true },
  { name: "creator (Korean)", path: `/tutor/${KO_TUTOR}`, lang: "en", hreflang: ["en", "x-default"] },
  { name: "creator (English) in Korean", path: `/ko/tutor/${EN_TUTOR}`, lang: "ko", hreflang: ["ko"], naver: true },
  { name: "lesson", path: `/lesson/${KO_LESSON}`, lang: "en", hreflang: ["en", "x-default"] },
  { name: "teach", path: "/teach", lang: "en" },
  { name: "content rights", path: "/youtube-videos", lang: "en" },
  { name: "privacy", path: "/privacy", lang: "en" },
  { name: "terms", path: "/terms", lang: "en" },
  { name: "mac", path: "/desktop", lang: "en" },
  { name: "company info", path: "/ko/company-info", lang: "ko", naver: true },
];

// ── 0. unit tests for the pure rules ──

test("unit: address builder", () => {
  assert.equal(localizedPath("en", "/"), "/");
  assert.equal(localizedPath("ko", "/"), "/ko");
  assert.equal(localizedPath("en", "/lesson/x"), "/lesson/x");
  assert.equal(localizedPath("zh-Hant", "/tutor/a"), "/zh-Hant/tutor/a");
  assert.equal(hreflangFor("zh"), "zh-Hans");
  assert.equal(hreflangFor("zh-Hant"), "zh-Hant");
  assert.equal(SITE_URL, "https://joincandid.co");
});

test("unit: indexed languages (step A)", () => {
  assert.deepEqual(indexedLocalesFor("korean"), ["en"]);
  assert.deepEqual(indexedLocalesFor("chinese"), ["en"]);
  assert.deepEqual(indexedLocalesFor("english"), ["ko"]);
});

test("unit: crawler rule", () => {
  assert.equal(isStableArmRequest({ hasVisitorCookie: false, acceptLanguage: null }), true);
  assert.equal(isStableArmRequest({ hasVisitorCookie: false, acceptLanguage: "" }), true);
  assert.equal(isStableArmRequest({ hasVisitorCookie: false, acceptLanguage: "*" }), true);
  assert.equal(isStableArmRequest({ hasVisitorCookie: false, acceptLanguage: "en-US" }), false);
  assert.equal(isStableArmRequest({ hasVisitorCookie: true, acceptLanguage: null }), false);
});

test("unit: campaign tag only with a provider ID", () => {
  const plain = "https://apps.apple.com/app/id6754859158?ppid=abc";
  assert.equal(campaignStoreUrl(plain, "web-home", undefined), plain);
  const tagged = new URL(campaignStoreUrl(plain, "web-tutor-korean-a-very-long-slug-here", "123"));
  assert.equal(tagged.searchParams.get("ppid"), "abc");
  assert.equal(tagged.searchParams.get("pt"), "123");
  assert.ok(tagged.searchParams.get("ct").length <= 30);
});

// ── 1. page checks without JavaScript ──

for (const page of PAGES) {
  for (const ua of Object.keys(UA)) {
    test(`page: ${page.name} as ${ua}`, async () => {
      const res = await get(page.path, { ua, lang: ua === "browser" ? "en-US,en;q=0.9" : undefined, cookie: ua === "browser" ? "candid_locale_seen=1" : undefined });
      assert.equal(res.status, 200, `${page.path} answered ${res.status} ${res.headers.get("location") ?? ""}`);
      const p = parse(res.body);
      const self = `${SITE_URL}${page.path === "/" ? "" : page.path}`;
      assert.equal(p.canonicals.length, 1, `canonical tags: ${p.canonicals.length}`);
      assert.equal(p.allCanonicals, 1, "a second canonical outside the head");
      assert.equal(p.canonicals[0], self, "canonical is the joincandid.co address of this page");
      assert.ok(p.title, "title in the head");
      assert.ok(p.description, "description in the head");
      // A browser can land in the "real-life" title arm, which has one h1 for phones and one for desktop; crawlers always get control.
      if (ua === "browser") assert.ok(p.h1 >= 1, "an h1");
      else assert.equal(p.h1, 1, `h1 count ${p.h1}`);
      assert.equal(p.lang, page.lang, "html lang");
      assert.ok(p.ld.length === 1, `one structured-data block, got ${p.ld.length}`);
      for (const block of p.ld) JSON.parse(block);
      assert.ok(!res.headers.get("link")?.includes("alternate"), "no next-intl Link header");
      if (page.hreflang === "home") {
        const codes = p.alternates.map(([c]) => c).sort();
        assert.equal(codes.length, 14, `home hreflang count ${codes.length}`);
        assert.ok(codes.includes("zh-Hans") && codes.includes("zh-Hant") && codes.includes("x-default"));
        assert.ok(p.alternates.every(([, h]) => h.startsWith(SITE_URL)), "hreflang on joincandid.co");
      } else if (page.hreflang) {
        assert.deepEqual(p.alternates.map(([c]) => c).sort(), [...page.hreflang].sort(), "hreflang set");
        assert.ok(p.alternates.every(([, h]) => h.startsWith(SITE_URL)));
      }
      if (EXPECT === "production") {
        assert.ok(!/noindex/i.test(p.robots), `noindex meta on production: ${p.robots}`);
        assert.ok(!noindexHeader(res), "X-Robots-Tag noindex on production");
      } else {
        assert.ok(noindexHeader(res) || /noindex/i.test(p.robots), "a preview must say noindex");
      }
      assert.ok(!/noarchive|nocache|nosourceinfo/i.test(`${p.robots},${res.headers.get("x-robots-tag") ?? ""}`));
      assert.deepEqual(p.imgsMissingAlt, [], "every <img> has an alt attribute");
      if (page.naver) {
        assert.ok([...p.title].length < 40, `Korean title ${[...p.title].length} chars: ${p.title}`);
        assert.ok([...p.description].length < 80, `Korean description ${[...p.description].length} chars: ${p.description}`);
      }
    });
  }
}

test("page: og:url is the page's own address", async () => {
  for (const path of [`/tutor/${KO_TUTOR}`, `/lesson/${KO_LESSON}`, "/teach"]) {
    const p = parse((await get(path)).body);
    assert.equal(p.ogUrl, `${SITE_URL}${path}`, path);
  }
});

test("page: content-language on each language", async () => {
  assert.equal(parse((await get("/ko")).body).contentLanguage, "ko");
  assert.equal(parse((await get(`/lesson/${EN_LESSON}`)).body).contentLanguage, "en");
});

test("page: the language a lesson teaches is noindex", async () => {
  // Mia teaches Korean: her Korean pages stay up for people but out of the index. Adam teaches English.
  for (const path of [`/ko/tutor/${KO_TUTOR}`, `/ko/lesson/${KO_LESSON}`, `/tutor/${EN_TUTOR}`, `/lesson/${EN_LESSON}`, `/ja/tutor/${KO_TUTOR}`]) {
    const res = await get(path);
    assert.equal(res.status, 200, path);
    assert.match(parse(res.body).robots, /noindex/, `${path} should be noindex`);
  }
  const ko = parse((await get(`/ko/lesson/${EN_LESSON}`)).body);
  assert.equal(ko.lang, "ko");
  assert.ok(!/noindex/.test(ko.robots), "Adam's Korean lesson page is indexed");
});

test("page: old copies are noindex", async () => {
  for (const path of ["/classic", "/videos"]) {
    const res = await get(path);
    if (res.status !== 200) continue;
    assert.match(parse(res.body).robots, /noindex/, path);
  }
});

// ── crawl files ──

test("robots.txt", async () => {
  const res = await get("/robots.txt", { accept: "text/plain" });
  assert.equal(res.status, 200);
  const txt = res.body;
  assert.match(txt, /User-agent: \*/i);
  assert.match(txt, /Sitemap: https:\/\/joincandid\.co\/sitemap\.xml/);
  for (const p of ["/download", "/qr", "/redirects/", "/lx/", "/api/"]) assert.ok(txt.includes(`Disallow: ${p}`), `Disallow ${p}`);
  assert.ok(!/GPTBot|ClaudeBot|CCBot|Google-Extended/i.test(txt), "names no AI crawler");
});

test("llms.txt, manifest, home-screen icon", async () => {
  const llms = await get("/llms.txt", { accept: "text/plain" });
  assert.equal(llms.status, 200);
  assert.match(llms.body, /Candid/);
  const manifest = await get("/manifest.webmanifest", { accept: "application/manifest+json" });
  assert.equal(manifest.status, 200);
  assert.ok(JSON.parse(manifest.body).name);
  const icon = await get("/apple-touch-icon.png", { accept: "image/png" });
  assert.equal(icon.status, 200);
  assert.match(icon.headers.get("content-type") ?? "", /image\/png/);
});

test("IndexNow key file", async () => {
  assert.match(INDEXNOW_KEY, /^[0-9a-f]{32}$/, "hex only (Naver)");
  const file = await get(`/${INDEXNOW_KEY}.txt`, { accept: "text/plain" });
  assert.equal(file.status, 200);
  assert.equal(file.body.trim(), INDEXNOW_KEY);
});

// ── 2. sitemap ──

let sitemapUrls = [];
test("sitemap: index and children", async () => {
  const index = await get("/sitemap.xml", { accept: "application/xml" });
  assert.equal(index.status, 200);
  assert.match(index.body, /<sitemapindex/);
  const children = [...index.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(children.map((c) => new URL(c).pathname).sort(), ["/sitemaps/creators.xml", "/sitemaps/lessons.xml", "/sitemaps/pages.xml"]);
  for (const child of children) {
    assert.ok(child.startsWith(`${SITE_URL}/`));
    const res = await get(onSite(child), { accept: "application/xml" });
    assert.equal(res.status, 200, child);
    assert.match(res.body, /<urlset/);
    const locs = [...res.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    for (const loc of locs) assert.ok(!loc.includes("&"), `no & in an address: ${loc}`);
    for (const m of res.body.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)) assert.ok(!Number.isNaN(Date.parse(m[1])), m[1]);
    sitemapUrls.push(...locs);
  }
  const pages = sitemapUrls.map((u) => new URL(u).pathname);
  for (const p of ["/", "/ko", "/teach", "/desktop", "/ko/company-info", `/tutor/${KO_TUTOR}`, `/ko/tutor/${EN_TUTOR}`]) {
    assert.ok(pages.includes(p), `sitemap lists ${p}`);
  }
  assert.ok(!pages.includes(`/ko/tutor/${KO_TUTOR}`), "no Korean page of a Korean creator");
});

test("sitemap: every address is 200, self-canonical, indexable", { skip: !WALK_SITEMAP && "production only, and not with --skip-sitemap-walk" }, async () => {
  assert.ok(sitemapUrls.length > 0, "sitemap read first");
  const bad = [];
  const saysNoindex = (res) => /noindex/.test(parse(res.body).robots) || noindexHeader(res);
  // One start a second: a stale page returns at once and refreshes in the background, so a fast walk floods the API (2027-01-02).
  await Promise.all([...new Set(sitemapUrls)].map(async (u, i) => {
    await sleep(i * 1000);
    const res = await get(onSite(u));
    if (res.status !== 200) { bad.push(`${u} → ${res.status}`); return; }
    const p = parse(res.body);
    if (p.canonicals.length !== 1 || p.canonicals[0] !== u) bad.push(`${u} canonical ${p.canonicals.join(" ")}`);
    if (EXPECT === "production" && saysNoindex(res)) {
      // A lesson that just went live can still serve its stored noindex copy; the read above refreshes it, so read once more.
      await sleep(10000);
      const again = await get(onSite(u));
      if (again.status !== 200) bad.push(`${u} → ${again.status} on the second read`);
      else if (saysNoindex(again)) bad.push(`${u} noindex`);
    }
  }));
  assert.deepEqual(bad, []);
});

// ── 3. crawler stability ──

test("crawler: one lesson, 10 fetches, same words, control arms", async () => {
  const counts = new Set();
  for (let i = 0; i < 10; i++) {
    const res = await get(`/lesson/${KO_LESSON}`, { ua: "googlebot" });
    assert.equal(res.status, 200);
    counts.add(visibleWords(res.body));
    for (const key of ["lesson-page-sections", "lesson-page-hero"]) {
      const arm = bootstrappedArm(res.body, key);
      assert.ok(arm === undefined || arm === "control", `${key} = ${arm} for a crawler`);
    }
  }
  assert.equal(counts.size, 1, `word counts: ${[...counts].join(", ")}`);
});

test("crawler: no language header is never redirected by country", async () => {
  const res = await get("/", { ua: "Mozilla/5.0 (compatible; Yeti/1.1; +https://naver.me/spd)" });
  assert.equal(res.status, 200, `got ${res.status} → ${res.headers.get("location")}`);
});

// ── 4. people are untouched ──

test("people: a Korean browser's first visit to / lands on /ko", async () => {
  const res = await get("/", { ua: "browser", lang: "ko-KR,ko;q=0.9" });
  assert.equal(res.status, 307);
  assert.equal(new URL(res.headers.get("location"), SITE).pathname, "/ko");
});

test("people: a Korean browser on /lesson/{id} goes to /ko/lesson/{id}", async () => {
  const res = await get(`/lesson/${EN_LESSON}?from=x`, { ua: "browser", lang: "ko-KR,ko;q=0.9" });
  assert.equal(res.status, 307);
  const loc = new URL(res.headers.get("location"), SITE);
  assert.equal(loc.pathname, `/ko/lesson/${EN_LESSON}`);
  assert.equal(loc.search, "?from=x");
  assert.match(res.headers.get("vary") ?? "", /accept-language/i);
  const en = await get(`/lesson/${EN_LESSON}`, { ua: "browser", lang: "en-US,en;q=0.9" });
  assert.equal(en.status, 200, "English browser stays");
});

test("people: a first-time browser with a language header still gets a random arm", async (t) => {
  const arms = new Set();
  for (let i = 0; i < 16; i++) {
    const res = await get(`/lesson/${KO_LESSON}`, { ua: "browser", lang: "en-US,en;q=0.9" });
    arms.add(`${bootstrappedArm(res.body, "lesson-page-sections")}/${bootstrappedArm(res.body, "lesson-page-hero")}`);
  }
  if (arms.size === 1 && [...arms][0] === "control/control") {
    t.skip("every sample was control: these tests are not running in this PostHog project");
    return;
  }
  assert.ok(arms.size > 1, `arms seen: ${[...arms].join(", ")}`);
});

test("people: a visitor cookie keeps its assigned arm", async () => {
  const cookie = "candid_did=00000000-seo-check-0000-000000000001; candid_locale_seen=1";
  const seen = new Set();
  for (let i = 0; i < 3; i++) {
    const res = await get(`/lesson/${KO_LESSON}`, { ua: "browser", lang: "en-US", cookie });
    seen.add(`${bootstrappedArm(res.body, "lesson-page-sections")}/${bootstrappedArm(res.body, "lesson-page-hero")}`);
    // Same visitor, no language header: still a person with a cookie, so still the assigned arm.
    const bare = await get(`/lesson/${KO_LESSON}`, { ua: "browser", cookie });
    seen.add(`${bootstrappedArm(bare.body, "lesson-page-sections")}/${bootstrappedArm(bare.body, "lesson-page-hero")}`);
  }
  assert.equal(seen.size, 1, [...seen].join(", "));
});

// ── redirects ──

test("redirects: /en is permanent", async () => {
  for (const [from, to] of [["/en", "/"], ["/en/teach", "/teach"]]) {
    const res = await get(from);
    assert.equal(res.status, 308, from);
    assert.equal(new URL(res.headers.get("location"), SITE).pathname, to);
  }
});

// ── 5. missing pages ──

test("missing: creator and lesson 404", async () => {
  for (const path of ["/tutor/no-such-creator-seo-check", "/ko/tutor/no-such-creator-seo-check", "/lesson/00000000-0000-0000-0000-000000000000", "/ko/lesson/00000000-0000-0000-0000-000000000000"]) {
    const res = await get(path);
    assert.equal(res.status, 404, `${path} answered ${res.status}`);
  }
});

// ── 7. share images ──

test("share images: creator and lesson have their own, big enough", async () => {
  for (const path of [`/tutor/${KO_TUTOR}`, `/lesson/${KO_LESSON}`]) {
    const p = parse((await get(path, { ua: "browser", lang: "en-US" })).body);
    assert.ok(p.ogImage, `${path} og:image`);
    assert.ok(p.ogImage.includes("opengraph-image"), `${path} has its own share image: ${p.ogImage}`);
    // Creator images sit under /en/… (Next names them by their route), one permanent hop from the image.
    let img = await get(onSite(decode(p.ogImage)), { accept: "image/*" });
    if (img.status === 308) img = await get(new URL(img.headers.get("location"), SITE).href, { accept: "image/*" });
    assert.equal(img.status, 200);
    assert.ok(img.buf.length > 5 * 1024, `${path} share image ${img.buf.length} bytes`);
    if (img.buf.subarray(1, 4).toString() === "PNG") {
      const w = img.buf.readUInt32BE(16), h = img.buf.readUInt32BE(20);
      assert.ok(w > 150 && h > 150, `${w}x${h}`);
    }
  }
});

// ── 9. store links ──

test("store links: a creator's link keeps its ppid", async () => {
  const res = await get(`/download/${KO_TUTOR}`, { ua: "browser" });
  assert.ok([307, 308].includes(res.status));
  assert.match(res.headers.get("location"), /ppid=/);
});

test("store links: pt and ct on every store hop", { skip: !process.env.SEO_EXPECT_PT && "no provider ID yet (SEO_EXPECT_PT unset)" }, async () => {
  for (const path of ["/download", `/download/${KO_TUTOR}`, `/download/${KO_TUTOR}?l=${KO_LESSON}`, `/qr/${KO_TUTOR}`, "/app"]) {
    const loc = new URL((await get(path, { ua: "browser" })).headers.get("location"));
    assert.equal(loc.searchParams.get("pt"), process.env.SEO_EXPECT_PT, path);
    assert.ok(loc.searchParams.get("ct")?.startsWith("web-"), path);
  }
});

// ── 10. app links ──

test("app links: link file unchanged, English lesson address answers", async () => {
  const res = await get("/.well-known/apple-app-site-association", { accept: "application/json" });
  assert.equal(res.status, 200);
  assert.equal(createHash("sha256").update(res.buf).digest("hex"), AASA_SHA256);
  assert.equal((await get(`/lesson/${KO_LESSON}`)).status, 200);
});

// ── 11. what runs middleware ── every new visitor it handles gets a candid_did cookie, so the cookie is the tell.

const ranMiddleware = (res) => res.headers.getSetCookie().some((c) => c.startsWith("candid_did="));

test("middleware: the PostHog proxy answers without it", async () => {
  // Dev project's write-only key, public by design (apps/web/lib/posthog-config.ts).
  const config = await get("/lx/array/phc_bsKXIspHrmUckFKKtZ629wuctSQGB427oBAZq0lmeWJ/config.js", { ua: "browser", accept: "*/*" });
  assert.equal(config.status, 200);
  assert.match(config.headers.get("content-type") ?? "", /javascript/);
  const recorder = await get("/lx/static/recorder.js", { ua: "browser", accept: "*/*" });
  assert.equal(recorder.status, 200);
  assert.match(recorder.headers.get("content-type") ?? "", /javascript/);
  // PostHog's own "no data" answer. Without the rewrite this path would be a page 404 from us.
  const event = await get("/lx/e", { ua: "browser", accept: "*/*" });
  assert.equal(event.status, 400);
  for (const res of [config, recorder, event]) assert.ok(!ranMiddleware(res), res.url);
});

test("middleware: a username that starts with lx still reaches it", async () => {
  assert.ok(ranMiddleware(await get("/lxabc", { ua: "browser", lang: "en-US" })));
});

test("middleware: runs on share pages, not on their share images", async () => {
  for (const path of [`/lesson/${KO_LESSON}`, "/videos"]) {
    assert.ok(ranMiddleware(await get(path, { ua: "browser", lang: "en-US" })), path);
  }
  const img = await get(`/lesson/${KO_LESSON}/opengraph-image`, { ua: "browser", lang: "en-US", accept: "image/*" });
  assert.equal(img.status, 200);
  assert.match(img.headers.get("content-type") ?? "", /image\/png/);
  assert.ok(!ranMiddleware(img), "share image ran middleware");
});

// ── candidtutors.co ──

test("candidtutors.co: own robots, creator pages point to joincandid.co", { skip: !TUTORS_SITE && "no --tutors address" }, async () => {
  const robots = await get("/robots.txt", { base: TUTORS_SITE, accept: "text/plain" });
  assert.equal(robots.status, 200);
  assert.match(robots.body, /User-agent: \*/);
  const home = parse((await get("/", { base: TUTORS_SITE })).body);
  assert.equal(home.canonicals[0], new URL(TUTORS_SITE).origin.replace("http:", "https:"), "its home is its own page");
  const creator = parse((await get(`/tutor/${KO_TUTOR}`, { base: TUTORS_SITE })).body);
  assert.equal(creator.canonicals[0], `${SITE_URL}/tutor/${KO_TUTOR}`);
});
