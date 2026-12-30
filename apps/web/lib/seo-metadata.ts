import "server-only";
import { readFile } from "fs/promises";
import path from "path";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { isLocale, routing, type Locale } from "@/i18n/routing";
import { LESSON_LOCALE_HEADER, alternatesFor } from "./seo-rules";
import { pickLocale } from "./i18n-helpers";

const OG_LOCALES: Record<Locale, string> = {
  en: "en_US", ko: "ko_KR", ja: "ja_JP", zh: "zh_CN", "zh-Hant": "zh_TW", es: "es_ES",
  ru: "ru_RU", fr: "fr_FR", vi: "vi_VN", th: "th_TH", id: "id_ID",
  de: "de_DE", it: "it_IT",
};

// The site's link preview (iMessage, KakaoTalk, Instagram) for pages that have none of their own: exactly what the
// [locale] layout has always shown, plus og:url = the page's own address (plan site-seo-geo 7.4 item 3). A page
// that sets openGraph replaces the layout's whole block, so every page that needs og:url calls this.
export async function siteShareMetadata(locale: Locale, url?: string): Promise<Pick<Metadata, "openGraph" | "twitter">> {
  const t = await getTranslations({ locale, namespace: "metadata" });
  return {
    openGraph: {
      type: "website",
      locale: OG_LOCALES[locale] ?? OG_LOCALES.en,
      ...(url ? { url } : {}),
      title: t("title"),
      description: t("description"),
      siteName: "Candid",
      images: [{ url: "https://joincandid.co/mia-og-preview.png", alt: t("title") }],
    },
    twitter: {
      card: "summary_large_image",
      title: t("title"),
      description: t("description"),
      images: ["https://joincandid.co/mia-og-preview.png"],
    },
  };
}

// A share image as Next's own opengraph-image files print it.
export type ShareImage = { url: string; type: string; width: number; height: number; alt: string };

// A page's first sentence, from its markdown, for a description. Skips headings, rules and short label lines
// ("**Effective Date:** September 2024"); a page made only of those (company info) gives its first line.
export function firstSentence(markdown: string): string {
  const plain = (p: string) =>
    p.replace(/[*_`>]/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ").trim();
  const paragraphs = markdown
    .split(/\n\s*\n/)
    .map((p) => plain(p))
    .filter((p) => p && !p.startsWith("#") && !p.startsWith("|") && !/^-{3,}$/.test(p));
  const paragraph = paragraphs.find((p) => p.length >= 40) ?? paragraphs[0] ?? "";
  // A sentence ends at . ! ? before a capital letter or the end: "Inc. (" is not an end.
  const m = paragraph.match(/^.+?[.!?。](?=\s+[A-Z]|$)/);
  return (m ? m[0] : paragraph).trim();
}

// The /lesson route sits outside [locale]: its language comes from the address the middleware rewrote
// (/{locale}/lesson/{id}), and /lesson/{id} itself is English (plan site-seo-geo 7.1).
export async function lessonLocale(): Promise<Locale> {
  const value = (await headers()).get(LESSON_LOCALE_HEADER);
  return value && isLocale(value) ? value : routing.defaultLocale;
}

// /desktop is one address in every language (plan site-seo-geo 7.1): the browser's language picks the copy, and a
// request with no language header (crawlers) gets English. Page and layout read the same header.
export async function desktopLocale(): Promise<Locale> {
  return pickLocale((await headers()).get("accept-language"));
}

// Teach, Content Rights, Privacy, Terms, company info: their own title and description, a canonical from the main
// address, language tags for `indexed`, and noindex in any other language (plan site-seo-geo 7.5).
export async function staticPageMetadata({ locale, path, indexed, title, description }: {
  locale: Locale;
  path: string;
  indexed: readonly Locale[];
  title: string;
  description: string;
}): Promise<Metadata> {
  const alternates = alternatesFor(locale, path, indexed);
  return {
    title,
    description,
    alternates,
    ...(indexed.includes(locale) ? {} : { robots: { index: false, follow: true } }),
    ...(await siteShareMetadata(locale, alternates.canonical)),
  };
}

export function siteLocale(value: string): Locale {
  return isLocale(value) ? value : routing.defaultLocale;
}

// Legal text exists in en + ko only; every other locale reads the English.
export async function legalMarkdown(name: "privacy" | "terms", locale: string): Promise<string> {
  return readFile(path.join(process.cwd(), "public", "content", `${name}-${locale === "ko" ? "ko" : "en"}.md`), "utf-8");
}
