import AnonAnalytics from "@/components/AnonAnalytics";
import { lessonLocale } from "@/lib/seo-metadata";

export default async function LessonLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Each language version says its own language (plan site-seo-geo 7.1 rule 3).
  const locale = await lessonLocale();
  return (
    <html lang={locale}>
      <head>
        <meta name="color-scheme" content="dark" />
        <meta httpEquiv="content-language" content={locale} />
      </head>
      <body>
        <AnonAnalytics lessonPage>{children}</AnonAnalytics>
      </body>
    </html>
  );
}
