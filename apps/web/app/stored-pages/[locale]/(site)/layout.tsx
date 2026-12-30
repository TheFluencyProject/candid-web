import type { Metadata } from "next";
import { generateMetadata as siteMetadata } from "@/app/[locale]/layout";
import SiteShell from "@/components/SiteShell";
import { SITE_CRAWLER } from "@/lib/posthog-server";
import { storedLocale, type StoredParams } from "../stored-locale";

export const revalidate = 3600; // STORED_PAGE_SECONDS

// None at build time: each page is made on its first visit, then kept.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: StoredParams }): Promise<Metadata> {
  await storedLocale(params);
  return siteMetadata({ params });
}

export default async function StoredSiteLayout({ children, params }: { children: React.ReactNode; params: StoredParams }) {
  const locale = await storedLocale(params);
  return <SiteShell locale={locale} visitor={SITE_CRAWLER} mobileCta={locale === "en" ? "control" : undefined}>{children}</SiteShell>;
}
