import "server-only";
import { routing, type Locale } from "@/i18n/routing";
import { fetchPublicCreators, fetchSitemapData } from "./api";
import { absoluteUrl, alternatesFor, indexedLocalesFor } from "./seo-rules";

// The site's indexable addresses (plan site-seo-geo 7.2, 7.3, 7.4 item 2). Every address is built from the main
// address; each comes with its language versions, a last-changed date only when the backend has one (never "now"),
// and a picture where there is one. Read by the sitemap files, llms.txt and the IndexNow job.

export interface SitemapEntry {
  url: string;
  // hreflang → address, x-default included. Empty for single-language pages.
  languages: Record<string, string>;
  lastModified?: string;
  image?: { url: string; title?: string };
}

export type SitemapSection = "pages" | "creators" | "lessons";
export const SITEMAP_SECTIONS: SitemapSection[] = ["pages", "creators", "lessons"];

function entries(path: string, indexed: readonly Locale[], extra: Omit<SitemapEntry, "url" | "languages"> = {}): SitemapEntry[] {
  return indexed.map((locale) => {
    const { canonical, languages } = alternatesFor(locale, path, indexed);
    return { url: canonical, languages: indexed.length > 1 ? languages : {}, ...extra };
  });
}

export function pageEntries(): SitemapEntry[] {
  return [
    ...entries("/", routing.locales, { image: { url: absoluteUrl("en", "/mia-og-preview.png") } }),
    ...entries("/teach", routing.locales),
    ...entries("/youtube-videos", routing.locales),
    ...entries("/privacy", ["en", "ko"]),
    ...entries("/terms", ["en", "ko"]),
    // One address in every language: English for crawlers (plan 7.1).
    ...entries("/desktop", ["en"]),
    ...entries("/company-info", ["ko"]),
  ];
}

export async function creatorEntries(): Promise<SitemapEntry[]> {
  const data = await fetchSitemapData().catch(() => null);
  const photos = await fetchPublicCreators(data ? data.tutors.map((t) => t.teaching_language) : undefined);
  const photoBySlug = new Map(photos.map((p) => [p.slug, p.large_profile_picture_url ?? p.profile_picture_url]));
  // The backend's list when it's live; until then the creator row's own list (no last-changed date).
  const creators = data
    ? data.tutors
    : photos.map((p) => ({ slug: p.slug, teaching_language: p.teaching_language, updated_at: null }));
  return creators.flatMap((c) => {
    const photo = photoBySlug.get(c.slug);
    return entries(`/tutor/${c.slug}`, indexedLocalesFor(c.teaching_language), {
      ...(c.updated_at ? { lastModified: c.updated_at } : {}),
      ...(photo ? { image: { url: photo } } : {}),
    });
  });
}

// Empty until GET /public/sitemap is live on the API this build reads.
export async function lessonEntries(): Promise<SitemapEntry[]> {
  const data = await fetchSitemapData().catch(() => null);
  if (!data) return [];
  return data.lessons.flatMap((l) =>
    entries(`/lesson/${l.lesson_id}`, indexedLocalesFor(l.teaching_language), {
      ...(l.updated_at ? { lastModified: l.updated_at } : {}),
      ...(l.thumbnail_url ? { image: { url: l.thumbnail_url, ...(l.title ? { title: l.title } : {}) } } : {}),
    }),
  );
}

export async function sectionEntries(section: SitemapSection): Promise<SitemapEntry[]> {
  if (section === "pages") return pageEntries();
  if (section === "creators") return creatorEntries();
  return lessonEntries();
}

const escapeXml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export function urlsetXml(list: SitemapEntry[]): string {
  const urls = list.map((e) => [
    "  <url>",
    `    <loc>${escapeXml(e.url)}</loc>`,
    ...Object.entries(e.languages).map(
      ([hreflang, href]) => `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${escapeXml(href)}"/>`,
    ),
    ...(e.lastModified ? [`    <lastmod>${new Date(e.lastModified).toISOString()}</lastmod>`] : []),
    ...(e.image
      ? [
          "    <image:image>",
          `      <image:loc>${escapeXml(e.image.url)}</image:loc>`,
          ...(e.image.title ? [`      <image:title>${escapeXml(e.image.title)}</image:title>`] : []),
          "    </image:image>",
        ]
      : []),
    "  </url>",
  ].join("\n"));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
}

export function xmlResponse(xml: string): Response {
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
  });
}
