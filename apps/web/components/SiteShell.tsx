import Script from "next/script";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { PostHogProvider } from "@/components/PostHogProvider";
import InAppBrowserBlocker from "@/components/InAppBrowserBlocker";
import DownloadQRInterceptor from "@/components/DownloadQRInterceptor";
import { CTA_FLAG_KEY, QR_CARD_FLAG_KEY, TUTOR_SECTIONS_FLAG_KEY, TUTOR_TITLE_FLAG_KEY, type MobileCtaVariant } from "@/lib/posthog-config";
import type { SiteVisitor } from "@/lib/posthog-server";

type Props = {
  children: React.ReactNode;
  locale: Locale;
  visitor: SiteVisitor;
  // English only: the test runs there.
  mobileCta?: MobileCtaVariant;
};

// The <html> of every [locale] page, for app/[locale] (per visitor) and app/stored-pages (one copy for crawlers).
// The caller has set the request locale.
export default async function SiteShell({ children, locale, visitor, mobileCta }: Props) {
  const { distinctId, stableArms, flags } = visitor;
  const bootstrapFlags: Record<string, string | boolean> = {
    ...(mobileCta ? { [CTA_FLAG_KEY]: mobileCta } : {}),
    [QR_CARD_FLAG_KEY]: flags.qr,
    [TUTOR_SECTIONS_FLAG_KEY]: flags.tutorSections,
    [TUTOR_TITLE_FLAG_KEY]: flags.tutorTitle,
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
              // A crawler (no cookie, no language header) keeps the control popup but is never counted in the test.
              qrArm={stableArms ? undefined : flags.qr}
            />
          </PostHogProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
