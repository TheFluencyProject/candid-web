import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import JsonLd from "@/components/JsonLd";
import { routing } from "@/i18n/routing";
import { siteLocale, staticPageMetadata } from "@/lib/seo-metadata";
import { siteData } from "@/lib/structured-data";
import SiteFooter from "@/components/SiteFooter";
import YoutubeVideosList from "@/components/YoutubeVideosList";

type Props = {
  params: Promise<{ locale: string }>;
};

// Content Rights: "{footer label} | Candid", and the page's first sentence. Translated, so every language.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = siteLocale((await params).locale);
  const tFooter = await getTranslations({ locale, namespace: "footer" });
  const t = await getTranslations({ locale, namespace: "youtube_videos" });
  return staticPageMetadata({
    locale,
    path: "/youtube-videos",
    indexed: routing.locales,
    title: `${tFooter("youtube_videos")} | Candid`,
    description: t("description_1"),
  });
}

export default async function YoutubeVideosPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#18181C" }}>
      <JsonLd data={siteData(siteLocale(locale))} />
      <YoutubeVideosList />
      <SiteFooter />
    </div>
  );
}
