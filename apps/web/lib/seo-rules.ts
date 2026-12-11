// Search-engine rules (plan site-seo-geo-2026-12-11, sections 7.1 to 7.3). Pure: no imports that run, so
// scripts/seo-check.mjs can unit-test it with Node's own type stripping, and middleware (Edge) can use it.
import type { Locale } from "../i18n/routing";

// The one main address. Every canonical, hreflang, sitemap line and structured-data id is built from it,
// never from the request's host (candidtutors.co and previews serve the same pages).
export const SITE_URL = "https://joincandid.co";

// IndexNow key (Bing, Naver, Yandex, Seznam). Public by design: it is served at /{key}.txt on every domain
// so the engines can check we own it. Hex only — Naver refuses anything else.
export const INDEXNOW_KEY = "fba9459b07d3dbb9f9773dc361c48eec";

// Request header the middleware stamps (and overwrites, so nobody can send their own) when a request came
// with no visitor cookie and no Accept-Language header. The middleware hands a new visitor an id before the
// page runs, so the page can't tell from the cookie alone.
export const STABLE_ARMS_HEADER = "x-candid-stable-arms";

// Request header the middleware sets when it rewrites /{locale}/lesson/{id} into the /lesson route (which sits
// outside [locale]): the page's language. Absent = English.
export const LESSON_LOCALE_HEADER = "x-candid-lesson-locale";

// Plan 7.3: which site languages of creator and lesson pages search engines may index, by the language the
// creator teaches. Step A: English pages for everyone; Korean pages only for the creator who teaches English.
// Step B adds es, fr, vi as "all". A page in the language it teaches is never indexed (indexedLocalesFor).
// The home page is indexed in every language regardless.
const INDEXED_CONTENT_LOCALES: Partial<Record<Locale, "all" | readonly string[]>> = {
  en: "all",
  ko: ["english"],
};

// Site locale(s) a teaching language is written in, for "a page in the language it teaches is noindex".
const TEACHING_LANGUAGE_LOCALES: Record<string, readonly Locale[]> = {
  english: ["en"],
  korean: ["ko"],
  chinese: ["zh", "zh-Hant"],
  japanese: ["ja"],
  spanish: ["es"],
  french: ["fr"],
  german: ["de"],
  italian: ["it"],
  russian: ["ru"],
  vietnamese: ["vi"],
  thai: ["th"],
  indonesian: ["id"],
};

export function indexedLocalesFor(teachingLanguage: string): Locale[] {
  const own = TEACHING_LANGUAGE_LOCALES[teachingLanguage] ?? [];
  return (Object.keys(INDEXED_CONTENT_LOCALES) as Locale[]).filter((locale) => {
    const on = INDEXED_CONTENT_LOCALES[locale];
    return !own.includes(locale) && (on === "all" || !!on?.includes(teachingLanguage));
  });
}

// "/tutor/mia" in "ko" → "/ko/tutor/mia"; English has no prefix ("as-needed").
export function localizedPath(locale: Locale, path: string): string {
  if (locale === "en") return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

export function absoluteUrl(locale: Locale, path: string): string {
  const p = localizedPath(locale, path);
  return p === "/" ? SITE_URL : `${SITE_URL}${p}`;
}

// hreflang wants the script for Chinese: /zh is Simplified.
export function hreflangFor(locale: Locale): string {
  return locale === "zh" ? "zh-Hans" : locale;
}

// canonical + hreflang for a page served in `locale`, whose indexed languages are `indexed`.
// x-default is English, and only when English is one of them.
export function alternatesFor(locale: Locale, path: string, indexed: readonly Locale[]) {
  const languages: Record<string, string> = Object.fromEntries(indexed.map((l) => [hreflangFor(l), absoluteUrl(l, path)]));
  if (indexed.includes("en")) languages["x-default"] = absoluteUrl("en", path);
  return { canonical: absoluteUrl(locale, path), languages };
}

// Plan 7.4 item 9: a request with no visitor cookie and no language header gets every test's control arm and
// no exposure event. Real browsers always send Accept-Language, so no person is affected.
export function isStableArmRequest({ hasVisitorCookie, acceptLanguage }: { hasVisitorCookie: boolean; acceptLanguage: string | null }): boolean {
  return !hasVisitorCookie && !namesALanguage(acceptLanguage);
}

// An Accept-Language that names a language. "*" alone (what some HTTP libraries send) names none.
export function namesALanguage(acceptLanguage: string | null): boolean {
  return (acceptLanguage ?? "").split(",").some((part) => {
    const tag = part.split(";")[0].trim();
    return tag !== "" && tag !== "*";
  });
}

// Plan 7.4 item 18: App Store campaign tag. Off until the provider ID (pt) is set in the environment
// (APP_STORE_PROVIDER_ID); then every store link gains pt + ct, next to any ppid. ct is 30 characters at most.
export function campaignStoreUrl(storeUrl: string, campaign: string, providerId: string | undefined): string {
  if (!providerId) return storeUrl;
  const url = new URL(storeUrl);
  url.searchParams.set("pt", providerId);
  url.searchParams.set("ct", campaign.slice(0, 30));
  return url.toString();
}
