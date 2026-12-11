import { getTranslations } from "next-intl/server";
import { fetchPublicCreators } from "@/lib/api";
import { localizeLanguageName } from "@/lib/i18n-helpers";
import { APP_STORE_URL } from "@/lib/platform";
import { SITE_URL, absoluteUrl, indexedLocalesFor } from "@/lib/seo-rules";

// llms.txt (plan site-seo-geo 7.4 item 15): what Candid is, in the site's own lines, and where its pages are.
// Almost no assistant fetches it today; it costs nothing.
export const dynamic = "force-dynamic";

export async function GET() {
  const t = await getTranslations({ locale: "en", namespace: "metadata" });
  const home = await getTranslations({ locale: "en", namespace: "home" });
  const creators = await fetchPublicCreators().catch(() => []);
  const strip = (s: string) => s.replace(/<[^>]+>/g, "");
  const lines = [
    "# Candid",
    "",
    `> ${t("title")}. ${t("description")}`,
    "",
    `${strip(home.raw("hero_title") as string)} ${home("hero_subtitle")}.`,
    "",
    "## Pages",
    "",
    `- [Candid](${SITE_URL}/)`,
    `- [Candid for Mac](${SITE_URL}/desktop)`,
    `- [Candid on the App Store](${APP_STORE_URL})`,
    "",
    "## Creators",
    "",
    ...creators.flatMap((c) => {
      const locale = indexedLocalesFor(c.teaching_language)[0];
      if (!locale) return [];
      return [`- [${c.name}, ${localizeLanguageName(c.teaching_language, "en")}](${absoluteUrl(locale, `/tutor/${c.slug}`)})`];
    }),
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, s-maxage=3600" },
  });
}
