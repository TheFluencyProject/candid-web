import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { routing, type Locale } from "@/i18n/routing";
import { alternatesFor } from "@/lib/seo-rules";
import { siteShareMetadata } from "@/lib/seo-metadata";
import { homeData } from "@/lib/structured-data";
import JsonLd from "@/components/JsonLd";
import SimpleLanding from "@/components/SimpleLanding";

// joincandid.co's home, for app/[locale] (per visitor) and app/stored-pages (one copy for crawlers).

/**
 * canonical + hreflang for the home page in every locale. Lives on the page, not [locale]/layout.tsx —
 * the layout also wraps /privacy, /terms, /tutor/*, which would all inherit a home canonical.
 *
 * Built from the main address (lib/seo-rules), never the request's host: previews and candidtutors.co serve
 * this route too. The home page is indexed in all 13 languages (plan site-seo-geo 7.3).
 */
export async function homeMetadata(locale: Locale): Promise<Metadata> {
  const alternates = alternatesFor(locale, "/", routing.locales);
  return {
    alternates,
    ...(await siteShareMetadata(locale, alternates.canonical)),
  };
}

// The caller has set the request locale.
export default async function HomePage({ locale }: { locale: Locale }) {
  const t = await getTranslations("metadata");
  return (
    <>
      <JsonLd data={homeData(locale, { name: t("title"), description: t("description") })} />
      <SimpleLanding locale={locale} />
    </>
  );
}
