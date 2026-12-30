import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { isLocale, type Locale } from "@/i18n/routing";
import { markStoredPage } from "@/lib/stored-page";

// Stored copies of the public pages, for requests with no visitor cookie and no language header (crawlers), which all
// get the same page anyway. next.config.js sends them here and middleware.ts lets them pass, so a stored page costs no
// middleware and no render. Nothing under app/stored-pages may read cookies(), headers() or searchParams: the page
// would stop being storable. Plan vercel-site-pause-and-cpu-fix-2026-12-30, section 9.

export type StoredParams = Promise<{ locale: string }>;

// First thing in every layout, page and generateMetadata here that isn't a plain re-export: the page's language comes
// from the address, and next-intl would read headers() for it otherwise.
export async function storedLocale(params: StoredParams): Promise<Locale> {
  markStoredPage();
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  return locale;
}
