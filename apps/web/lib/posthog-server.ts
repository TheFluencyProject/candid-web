import "server-only";
import { PostHog } from "posthog-node";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import {
  CTA_FLAG_KEY,
  LESSON_HERO_FLAG_KEY,
  QR_CARD_FLAG_KEY,
  LESSON_SECTIONS_FLAG_KEY,
  TUTOR_SECTIONS_FLAG_KEY,
  TUTOR_TITLE_FLAG_KEY,
  POSTHOG_HOST,
  POSTHOG_KEY,
  type LessonHeroVariant,
  type LessonSectionsVariant,
  type MobileCtaVariant,
  type QrCardVariant,
  type TutorSectionsVariant,
  type TutorTitleVariant,
} from "./posthog-config";
import { STABLE_ARMS_HEADER } from "./seo-rules";

// Module-scope client so the flag-definition cache and poller live across requests.
let client: PostHog | null = null;
function getClient(): PostHog {
  if (!client) {
    client = new PostHog(POSTHOG_KEY, { host: POSTHOG_HOST });
  }
  return client;
}

// One per request, shared by layout + page: the fallback UUID (cookie not stamped yet) must be the
// same value the layout bootstraps and the page bakes into the QR's sid.
export const getDistinctId = cache(async (): Promise<string> => {
  const cookieStore = await cookies();
  return cookieStore.get("candid_did")?.value ?? crypto.randomUUID();
});

// No visitor cookie and no language header (a crawler, plan site-seo-geo 7.4 item 9): the middleware says so, since
// it mints candid_did before the page runs. Such a request gets every test's control arm without asking PostHog, and
// pages pass no variant to their exposure code, so it is never counted.
export const isStableArmRequest = cache(async (): Promise<boolean> => {
  return (await headers()).get(STABLE_ARMS_HEADER) === "1";
});

// What a [locale] page takes from the request besides its address. SITE_CRAWLER is the answer for every crawler, and what
// the stored pages render with: control arms, never counted, no id (the browser SDK makes its own if it ever runs).
export interface SiteVisitor {
  distinctId?: string;
  stableArms: boolean;
  flags: { qr: QrCardVariant; tutorSections: TutorSectionsVariant; tutorTitle: TutorTitleVariant };
}
export const SITE_CRAWLER: SiteVisitor = {
  stableArms: true,
  flags: { qr: "control", tutorSections: "control", tutorTitle: "control" },
};

export async function getSiteVisitor(): Promise<SiteVisitor & { distinctId: string }> {
  const distinctId = await getDistinctId();
  return { distinctId, stableArms: await isStableArmRequest(), flags: await getLocalePageFlags(distinctId) };
}

// The same for the lesson page.
export interface LessonVisitor {
  distinctId?: string;
  stableArms: boolean;
  flags: { sections: LessonSectionsVariant; hero: LessonHeroVariant; qr: QrCardVariant };
}
export const LESSON_CRAWLER: LessonVisitor = {
  stableArms: true,
  flags: { sections: "control", hero: "control", qr: "control" },
};

export async function getLessonVisitor(): Promise<LessonVisitor> {
  const distinctId = await getDistinctId();
  return { distinctId, stableArms: await isStableArmRequest(), flags: await getLessonPageFlags(distinctId) };
}

// React.cache dedupes per-request: layout + page can both call this and we hit PostHog at most once.
// evaluateFlags doesn't auto-fire $feature_flag_called on the server — the client SDK
// emits the single exposure after bootstrap (see MobileCTABar).
export const getMobileCtaVariant = cache(
  async (distinctId: string): Promise<MobileCtaVariant> => {
    if (await isStableArmRequest()) return "control";
    try {
      const flags = await getClient().evaluateFlags(distinctId);
      const v = flags.getFlag(CTA_FLAG_KEY);
      return v === "download_app" ? "download_app" : "control";
    } catch {
      return "control";
    }
  },
);

// desktop-qr-card + tutor-page-sections + tutor-page-hero-title for the [locale] pages (landing, tutor pages…), in one call. Not evaluateFlags:
// its getFlag() does send a server $feature_flag_called (verified against the dev project), for every visitor including
// mobile — and these tests' exposures are the client's: DownloadQRInterceptor's when a desktop QR first shows, and the
// tutor page's FlagExposures (Korean tutors on joincandid.co only; the title's on wide screens only). getAllFlags reads without capturing. Cached, so the
// layout's bootstrap and the tutor page share it. (desktop-cta-qr's read is gone 11/18: no page renders its arms any more.)
export const getLocalePageFlags = cache(
  async (distinctId: string): Promise<SiteVisitor["flags"]> => {
    if (await isStableArmRequest()) return SITE_CRAWLER.flags;
    try {
      const flags = await getClient().getAllFlags(distinctId, {
        flagKeys: [QR_CARD_FLAG_KEY, TUTOR_SECTIONS_FLAG_KEY, TUTOR_TITLE_FLAG_KEY],
      });
      return {
        qr: flags[QR_CARD_FLAG_KEY] === "card" ? "card" : "control",
        tutorSections: flags[TUTOR_SECTIONS_FLAG_KEY] === "sections" ? "sections" : "control",
        tutorTitle: flags[TUTOR_TITLE_FLAG_KEY] === "real_life" ? "real_life" : "control",
      };
    } catch {
      return SITE_CRAWLER.flags;
    }
  },
);

// ?sections= / ?hero= / ?qr= force an arm on local + Vercel previews so each one can be rendered on demand.
// Never in production: a shared link must not override the visitor's assigned arm.
export function previewArm<T extends string>(param: string | string[] | undefined, arms: readonly T[]): T | null {
  if (process.env.VERCEL_ENV === "production") return null;
  return arms.find((arm) => arm === param) ?? null;
}

// Every lesson-page test in one read-only getAllFlags (same reason as above: the exposures are the client's —
// FlagExposure on the page, and DownloadQRInterceptor when the QR first shows). Cached, so the layout's bootstrap and
// the page share one call.
export const getLessonPageFlags = cache(
  async (distinctId: string): Promise<LessonVisitor["flags"]> => {
    if (await isStableArmRequest()) return LESSON_CRAWLER.flags;
    try {
      const flags = await getClient().getAllFlags(distinctId, {
        flagKeys: [LESSON_SECTIONS_FLAG_KEY, LESSON_HERO_FLAG_KEY, QR_CARD_FLAG_KEY],
      });
      return {
        sections: flags[LESSON_SECTIONS_FLAG_KEY] === "sections" ? "sections" : "control",
        hero: flags[LESSON_HERO_FLAG_KEY] === "path" ? "path" : "control",
        qr: flags[QR_CARD_FLAG_KEY] === "card" ? "card" : "control",
      };
    } catch {
      return LESSON_CRAWLER.flags;
    }
  },
);
