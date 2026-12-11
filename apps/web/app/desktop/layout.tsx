import AnonAnalytics from "@/components/AnonAnalytics";
import { desktopLocale } from "@/lib/seo-metadata";

// Top-level routes live outside /[locale], whose layout supplies <html>/<body>, so this route
// provides its own (mirrors app/lesson/layout.tsx). Dark color-scheme matches the page.
export default async function DesktopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The language the page is shown in (plan site-seo-geo 7.4 item 20).
  const locale = await desktopLocale();
  return (
    <html lang={locale}>
      <head>
        <meta name="color-scheme" content="dark" />
        <meta httpEquiv="content-language" content={locale} />
      </head>
      <body>
        <AnonAnalytics>{children}</AnonAnalytics>
      </body>
    </html>
  );
}
