import { PostHogProvider } from "@/components/PostHogProvider";
import type { Locale } from "@/i18n/routing";
import { LESSON_HERO_FLAG_KEY, LESSON_SECTIONS_FLAG_KEY, QR_CARD_FLAG_KEY } from "@/lib/posthog-config";
import type { LessonVisitor } from "@/lib/posthog-server";

// The <html> of the lesson page, for app/lesson (per visitor) and app/stored-pages (one copy for crawlers). Bootstraps
// lesson-page-sections, lesson-page-hero and desktop-qr-card (every locale); the page renders the same visitor's arms.
export default function LessonShell({ children, locale, visitor }: { children: React.ReactNode; locale: Locale; visitor: LessonVisitor }) {
  const { distinctId, flags } = visitor;
  return (
    // Each language version says its own language (plan site-seo-geo 7.1 rule 3).
    <html lang={locale}>
      <head>
        <meta name="color-scheme" content="dark" />
        <meta httpEquiv="content-language" content={locale} />
      </head>
      <body>
        <PostHogProvider
          distinctId={distinctId}
          bootstrapFlags={{ [LESSON_SECTIONS_FLAG_KEY]: flags.sections, [LESSON_HERO_FLAG_KEY]: flags.hero, [QR_CARD_FLAG_KEY]: flags.qr }}
        >
          {children}
        </PostHogProvider>
      </body>
    </html>
  );
}
