import type { Metadata } from "next";
import { getMessages, setRequestLocale } from "next-intl/server";
import { isLocale, routing } from "@/i18n/routing";
import { notFound } from "next/navigation";
import SiteShell from "@/components/SiteShell";
import { getMobileCtaVariant, getSiteVisitor } from "@/lib/posthog-server";
import { siteShareMetadata } from "@/lib/seo-metadata";

// Search-console ownership tags (plan site-seo-geo 7.4 item 16). Set in Vercel once Adam has each code; unset = no tag.
function verificationMetadata(): Metadata["verification"] {
  const other: Record<string, string> = {};
  if (process.env.BING_SITE_VERIFICATION) other["msvalidate.01"] = process.env.BING_SITE_VERIFICATION;
  if (process.env.NAVER_SITE_VERIFICATION) other["naver-site-verification"] = process.env.NAVER_SITE_VERIFICATION;
  return { google: process.env.GOOGLE_SITE_VERIFICATION || undefined, other };
}

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const messages = await getMessages();
  const t = messages.metadata as { title: string; description: string };

  // og:url is each page's own (it used to say the home page everywhere): pages set it via siteShareMetadata.
  return {
    title: t.title,
    description: t.description,
    verification: verificationMetadata(),
    icons: { apple: "/apple-touch-icon.png" },
    ...(await siteShareMetadata(isLocale(locale) ? locale : "en")),
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;

  // Validate locale
  if (!isLocale(locale)) {
    notFound();
  }

  // Enable static rendering
  setRequestLocale(locale);

  // Reading cookies opts this layout into dynamic rendering — required so the
  // server-decided variant matches the client SDK's bootstrap on first paint.
  // Crawlers don't come here: they get app/stored-pages.
  // desktop-qr-card (every locale): which QR a desktop Study / Download tap shows. desktop-cta-qr is gone (11/18).
  // tutor-page-sections + tutor-page-hero-title: read in the same call; only Korean tutor pages on joincandid.co render
  // them (and expose them).
  const visitor = await getSiteVisitor();
  const mobileCta = locale === "en" ? await getMobileCtaVariant(visitor.distinctId) : undefined;

  return <SiteShell locale={locale} visitor={visitor} mobileCta={mobileCta}>{children}</SiteShell>;
}
