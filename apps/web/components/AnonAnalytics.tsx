import { PostHogProvider } from "@/components/PostHogProvider";
import { getDistinctId } from "@/lib/posthog-server";

// Pageview tracking for the top-level routes that sit OUTSIDE /[locale] and so never saw the
// provider mounted in its layout: /videos, /g, /desktop (lesson share links have their own, LessonShell).
//
// Bare wiring: no test runs on these pages. distinct_id is the same candid_did the
// middleware stamps for these routes (ANON_ANALYTICS_ROUTES — they need their own matcher entries
// to get it), so a visitor who lands on a share link and then walks into the marketing site stays
// one person. The fallback below is a safety net: posthog register()s whatever it gets, so a fresh
// UUID per render would mint a new person on every load.
export default async function AnonAnalytics({ children }: { children: React.ReactNode }) {
  return (
    <PostHogProvider distinctId={await getDistinctId()} bootstrapFlags={{}}>
      {children}
    </PostHogProvider>
  );
}
