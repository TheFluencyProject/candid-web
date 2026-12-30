"use client";

import posthog from "posthog-js";
import { useEffect } from "react";
import { POSTHOG_KEY, POSTHOG_PROXY_PATH, POSTHOG_UI_HOST } from "@/lib/posthog-config";

// Survives React Fast Refresh + StrictMode double-mounts; posthog.init must only run once per browser load.
let initialized = false;

type Props = {
  children: React.ReactNode;
  // Unset on the stored pages (one copy for every crawler): the SDK then makes its own.
  distinctId?: string;
  // Server-decided flag values injected at first render so the client SDK
  // resolves the same variant without a post-mount swap.
  bootstrapFlags: Record<string, string | boolean>;
};

export function PostHogProvider({ children, distinctId, bootstrapFlags }: Props) {
  useEffect(() => {
    if (initialized) return;
    initialized = true;
    posthog.init(POSTHOG_KEY, {
      // Relative on purpose — same-origin proxy (next.config.js rewrites) on localhost, previews and prod alike.
      api_host: POSTHOG_PROXY_PATH,
      // Toolbar/app links can't be inferred from a relative api_host.
      ui_host: POSTHOG_UI_HOST,
      // SDK-native SPA tracking: one $pageview per pushState/replaceState/popstate, with the URL
      // already updated. Replaces the old manual tracker component, which sat as a CHILD of this
      // provider — React runs child effects before parent effects, so it ran before init() and its
      // first-load capture was dropped. That silently cost us every single-page session (web
      // analytics read 1 visitor/week).
      capture_pageview: "history_change",
      // Stamps the tutor on page views so a per-tutor funnel can start at the view (lesson URLs
      // are /lesson/<uuid>). Read from the DOM at send time rather than register/unregister: a
      // page's effect runs before this init, and a super property sticks until something clears
      // it. Next commits the new page before it pushes history, so a history_change pageview
      // already sees the new page's marker; pages without one get nothing.
      before_send: (event) => {
        if (event?.event !== "$pageview") return event;
        const tutorSlug = document.querySelector("[data-tutor-slug]")?.getAttribute("data-tutor-slug");
        if (tutorSlug) event.properties.tutor_slug = tutorSlug;
        return event;
      },
      bootstrap: {
        distinctID: distinctId,
        isIdentifiedID: false,
        featureFlags: bootstrapFlags,
      },
    });
    // No manual landing $pageview: the SDK sends its own one tick after init (once the tab is
    // visible), even when booted from this effect. A manual capture here doubled the landing on 89%
    // of sessions (posthog-js 1.376.4, Nov 2026).
  }, [distinctId, bootstrapFlags]);

  return <>{children}</>;
}
