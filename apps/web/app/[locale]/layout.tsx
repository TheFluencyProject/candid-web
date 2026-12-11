import type { Metadata } from "next";
import Script from "next/script";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { isLocale, routing } from "@/i18n/routing";
import { notFound } from "next/navigation";
import { PostHogProvider } from "@/components/PostHogProvider";
import InAppBrowserBlocker from "@/components/InAppBrowserBlocker";
import DownloadQRInterceptor from "@/components/DownloadQRInterceptor";
import { CTA_FLAG_KEY, QR_CARD_FLAG_KEY, TUTOR_SECTIONS_FLAG_KEY, TUTOR_TITLE_FLAG_KEY } from "@/lib/posthog-config";
import { getDistinctId, getLocalePageFlags, getMobileCtaVariant, isStableArmRequest } from "@/lib/posthog-server";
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
  const distinctId = await getDistinctId();
  // desktop-qr-card (every locale): which QR a desktop Study / Download tap shows. desktop-cta-qr is gone (11/18).
  // tutor-page-sections + tutor-page-hero-title: read in the same call; only Korean tutor pages on joincandid.co render
  // them (and expose them).
  const { qr: qrArm, tutorSections, tutorTitle } = await getLocalePageFlags(distinctId);
  // A crawler (no cookie, no language header) keeps the control popup but is never counted in the test.
  const stableArms = await isStableArmRequest();
  const bootstrapFlags: Record<string, string | boolean> = {
    ...(locale === "en" ? { [CTA_FLAG_KEY]: await getMobileCtaVariant(distinctId) } : {}),
    [QR_CARD_FLAG_KEY]: qrArm,
    [TUTOR_SECTIONS_FLAG_KEY]: tutorSections,
    [TUTOR_TITLE_FLAG_KEY]: tutorTitle,
  };

  // Get messages for client components
  const messages = await getMessages();

  return (
    <html lang={locale}>
      <head>
        {/* Google tag (gtag.js) */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-JC7C08X4X1"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-JC7C08X4X1');
          `}
        </Script>
        <link
          href="https://fonts.googleapis.com/css2?family=Sriracha&display=swap"
          rel="stylesheet"
        />
        {/* Smart App Banner — hidden for now, doesn't look good with the always-visible CTA button */}
        {/* <meta name="apple-itunes-app" content="app-id=6754859158" /> */}
        <meta name="color-scheme" content="dark" />
        <meta name="theme-color" content="#18181C" />
        {/* Bing reads this over hreflang. */}
        <meta httpEquiv="content-language" content={locale} />
      </head>
      <body>
        <NextIntlClientProvider messages={messages}>
          <PostHogProvider distinctId={distinctId} bootstrapFlags={bootstrapFlags}>
            {children}
            <InAppBrowserBlocker />
            <DownloadQRInterceptor
              label={(messages.tutor as { download_to_get_started: string }).download_to_get_started}
              qrArm={stableArms ? undefined : qrArm}
            />
          </PostHogProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
