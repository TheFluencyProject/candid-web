// Structured data (schema.org JSON-LD), plan site-seo-geo-2026-12-11 section 7.6. One block per page, built here.
// Only types a search engine documents a use for. Never a rating (Google forbids copying App Store ratings), and
// the same @id in every language: only translated fields change.
import type { Locale } from "@/i18n/routing";
import { APP_STORE_URL, MAC_DOWNLOAD_URL } from "./platform";
import { SITE_URL, absoluteUrl } from "./seo-rules";

const ORG_ID = `${SITE_URL}/#organization`;
const SITE_ID = `${SITE_URL}/#website`;
const APP_ID = `${SITE_URL}/#app`;
const MAC_APP_ID = `${SITE_URL}/desktop#app`;

// Korean pages name the Korean App Store address; every other language the address with no country.
export function appStoreUrlFor(locale: Locale): string {
  return locale === "ko" ? APP_STORE_URL.replace("apps.apple.com/app/", "apps.apple.com/kr/app/") : APP_STORE_URL;
}

type Node = Record<string, unknown>;

function organization(locale: Locale): Node {
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: "Candid",
    legalName: "The Fluency Project Inc.",
    url: SITE_URL,
    logo: `${SITE_URL}/app-icon.png`,
    // Naver reads sameAs for its "related channels".
    sameAs: [appStoreUrlFor(locale), "https://www.instagram.com/join.candid", "https://www.instagram.com/candidtutors"],
  };
}

function website(locale: Locale): Node {
  return { "@type": "WebSite", "@id": SITE_ID, name: "Candid", url: SITE_URL, publisher: { "@id": ORG_ID }, inLanguage: locale };
}

function breadcrumbs(items: { name: string; url: string }[]): Node {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: item.url })),
  };
}

function graph(locale: Locale, nodes: Node[]): Node {
  return { "@context": "https://schema.org", "@graph": [organization(locale), website(locale), ...nodes] };
}

// Every page without a type of its own: Organization + WebSite.
export function siteData(locale: Locale): Node {
  return graph(locale, []);
}

// Home: the iPhone app. Free to download; no rating.
export function homeData(locale: Locale, { name, description }: { name: string; description: string }): Node {
  return graph(locale, [{
    "@type": "MobileApplication",
    "@id": APP_ID,
    name,
    description,
    operatingSystem: "iOS",
    applicationCategory: "EducationalApplication",
    url: appStoreUrlFor(locale),
    installUrl: appStoreUrlFor(locale),
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    publisher: { "@id": ORG_ID },
  }]);
}

// Creator: ProfilePage about a Person, and Home › creator.
export function creatorData(locale: Locale, creator: {
  slug: string;
  name: string;
  description: string;
  image: string | null;
  sameAs: string[];
  languages: string[];
  homeName: string;
}): Node {
  const url = absoluteUrl(locale, `/tutor/${creator.slug}`);
  return graph(locale, [
    {
      "@type": "ProfilePage",
      "@id": `${url}#page`,
      url,
      inLanguage: locale,
      mainEntity: {
        "@type": "Person",
        "@id": `${SITE_URL}/tutor/${creator.slug}#person`,
        name: creator.name,
        description: creator.description,
        ...(creator.image ? { image: creator.image } : {}),
        ...(creator.sameAs.length ? { sameAs: creator.sameAs } : {}),
        ...(creator.languages.length ? { knowsLanguage: creator.languages } : {}),
      },
    },
    breadcrumbs([{ name: creator.homeName, url: absoluteUrl(locale, "/") }, { name: creator.name, url }]),
  ]);
}

// Lesson: Home › creator › lesson. VideoObject only once the clip plays on the page (plan V5, not built).
// The lesson itself is a LearningResource carrying its level, length and key words (plan V3: these stay as data only,
// nothing on the page shows them; never its caption lines). A field without a value is left out.
export function lessonData(locale: Locale, lesson: {
  id: string;
  title: string;
  creatorName: string;
  creatorSlug: string;
  homeName: string;
  level: string | null;
  durationSeconds: number | null;
  keyWords: string[];
}): Node {
  const url = absoluteUrl(locale, `/lesson/${lesson.id}`);
  const seconds = lesson.durationSeconds && lesson.durationSeconds > 0 ? Math.round(lesson.durationSeconds) : 0;
  return graph(locale, [
    {
      "@type": "LearningResource",
      "@id": `${SITE_URL}/lesson/${lesson.id}#lesson`,
      name: lesson.title,
      url,
      inLanguage: locale,
      ...(lesson.level ? { educationalLevel: lesson.level } : {}),
      // ISO 8601, e.g. PT12M5S.
      ...(seconds ? { timeRequired: `PT${Math.floor(seconds / 60) ? `${Math.floor(seconds / 60)}M` : ""}${seconds % 60 ? `${seconds % 60}S` : ""}` } : {}),
      ...(lesson.keyWords.length ? { keywords: lesson.keyWords.join(", ") } : {}),
    },
    breadcrumbs([
      { name: lesson.homeName, url: absoluteUrl(locale, "/") },
      { name: lesson.creatorName, url: absoluteUrl(locale, `/tutor/${lesson.creatorSlug}`) },
      { name: lesson.title, url: absoluteUrl(locale, `/lesson/${lesson.id}`) },
    ]),
  ]);
}

// Mac page: the desktop app, a direct download. No rating.
export function macData(locale: Locale, { name, description }: { name: string; description: string }): Node {
  return graph(locale, [{
    "@type": "SoftwareApplication",
    "@id": MAC_APP_ID,
    name,
    description,
    operatingSystem: "macOS",
    applicationCategory: "EducationalApplication",
    url: `${SITE_URL}/desktop`,
    downloadUrl: MAC_DOWNLOAD_URL,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    publisher: { "@id": ORG_ID },
  }]);
}
