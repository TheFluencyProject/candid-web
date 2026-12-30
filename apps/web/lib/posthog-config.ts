// Shared PostHog constants used by both the browser SDK (PostHogProvider)
// and the Node SDK (lib/posthog-server). Kept in one place so server-decide
// and client-bootstrap can't drift.

// Safe to hardcode: phc_ is PostHog's write-only project key, public by design, and it
// already ships in the browser bundle. This repo is PUBLIC (see README) — a key that isn't
// publishable must go in a Vercel env var instead.
// Same projects as the iOS app, so a web visitor and the app user they become are one person:
// production → Candid (prod), previews and local → Candid (dev). The browser bundle only sees
// the NEXT_PUBLIC_ copy Vercel exposes; server code and middleware read VERCEL_ENV.
const VERCEL_ENV = process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.VERCEL_ENV;
export const POSTHOG_KEY = VERCEL_ENV === "production"
  ? "phc_fR2U6mMjgFq6gVgNoHR1zjv8uKRbsDoLfPI950XhUEp"
  : "phc_bsKXIspHrmUckFKKtZ629wuctSQGB427oBAZq0lmeWJ";
// Ingestion + flags. Used directly by the Node SDK, and as the /lx proxy's upstream (twin: next.config.js rewrites).
export const POSTHOG_HOST = "https://us.i.posthog.com";
// CDN for the lazily-loaded bundles (recorder, surveys, remote config). Same twin.
export const POSTHOG_ASSETS_HOST = "https://us-assets.i.posthog.com";
// First-party path the browser SDK talks to — ad blockers block *.posthog.com by domain, so
// the client never names it. next.config.js rewrites() forwards this to the two hosts above.
// Deliberately meaningless: "ingest"/"track"/"analytics" are themselves blocklisted.
export const POSTHOG_PROXY_PATH = "/lx";
// Toolbar/app deep links, which can no longer be inferred from api_host once it's relative.
export const POSTHOG_UI_HOST = "https://us.posthog.com";
export const CTA_FLAG_KEY = "mobile-cta-copy";

export type MobileCtaVariant = "control" | "download_app";

// Desktop hero CTA on tutor + lesson pages: plan desktop-cta-qr-ab-test-2026-11-01.
export const DESKTOP_CTA_FLAG_KEY = "desktop-cta-qr";
export const DESKTOP_CTA_ARMS = ["control", "morph", "inline"] as const;
export type DesktopCtaVariant = (typeof DESKTOP_CTA_ARMS)[number];

// Lesson share page: the home page's sections under the first screen. Plan lesson-page-landing-sections-2026-11-17.
export const LESSON_SECTIONS_FLAG_KEY = "lesson-page-sections";
export const LESSON_SECTIONS_ARMS = ["control", "sections"] as const;
export type LessonSectionsVariant = (typeof LESSON_SECTIONS_ARMS)[number];

// Lesson share page hero: today's thumbnail hero vs the lesson's path beside it. Stacked on lesson-page-sections.
// Plan lesson-page-path-2026-11-18.
export const LESSON_HERO_FLAG_KEY = "lesson-page-hero";
export const LESSON_HERO_ARMS = ["control", "path"] as const;
export type LessonHeroVariant = (typeof LESSON_HERO_ARMS)[number];

// Desktop QR after a Study / Download tap, site-wide (landing, tutor pages, the lesson page's path hero): today's
// centred blur popup vs a card floating in the bottom-right corner that stays. Plan lesson-page-qr-card-2026-11-18.
export const QR_CARD_FLAG_KEY = "desktop-qr-card";
export const QR_CARD_ARMS = ["control", "card"] as const;
export type QrCardVariant = (typeof QR_CARD_ARMS)[number];

// Tutor pages (joincandid.co, Korean tutors): the "Learn with {name} & other creators" row vs the lesson page's
// "How Candid works" divider + home sections. Plan tutor-page-landing-sections-ab-2026-11-20.
export const TUTOR_SECTIONS_FLAG_KEY = "tutor-page-sections";
export const TUTOR_SECTIONS_ARMS = ["control", "sections"] as const;
export type TutorSectionsVariant = (typeof TUTOR_SECTIONS_ARMS)[number];

// Tutor pages (same eligibility as tutor-page-sections), wide layout only (lg, ≥1024 px): today's "Less scrolling. More
// speaking." vs home's "Learn real-life Korean" (Lobster on "real-life"). Plan tutor-page-hero-title-ab-2026-12-02.
export const TUTOR_TITLE_FLAG_KEY = "tutor-page-hero-title";
export const TUTOR_TITLE_ARMS = ["control", "real_life"] as const;
export type TutorTitleVariant = (typeof TUTOR_TITLE_ARMS)[number];
