"use client";

import { useState, useEffect, useCallback } from "react";
import posthog from "posthog-js";
import AndroidWaitlistOverlay, { type AndroidWaitlistTarget } from "@/components/AndroidWaitlistOverlay";
import type { AndroidWaitlistSurface } from "@/lib/api";
import { isAndroid } from "@/lib/in-app-browser";
import { buildQrUrl } from "@/lib/qr-url";
import type { DesktopCtaVariant } from "@/lib/posthog-config";
import QRModal from "@/components/QRModal";

// Which page the click happened on, for the funnel. Custom-domain tutor pages rewrite server-side
// so their pathname is "/" — they render join-sheet buttons, not /download anchors, so they never
// reach this in practice.
// The language prefix (/ja, /zh-Hant) is optional on both.
function describePage(pathname: string): { surface: AndroidWaitlistSurface; lesson_id: string | null } {
  const lesson = pathname.match(/^(?:\/[a-z]{2}(?:-Hant)?)?\/lesson\/([^/]+)/);
  if (lesson) return { surface: "lesson", lesson_id: lesson[1] };
  if (/^(?:\/[a-z]{2}(?:-Hant)?)?\/tutor\//.test(pathname)) return { surface: "tutor", lesson_id: null };
  return { surface: "site", lesson_id: null };
}

// Universal desktop behavior for every "/download…" link on the marketing site: a desktop user can't
// install an iOS app, so instead of navigating we pop a QR to scan with an iPhone. Android can't
// install it either, so Android taps (any width) get the waitlist overlay instead. iPhone/iPad
// clicks fall through and navigate normally.
//
// The QR encodes /qr/<slug>, NOT the /download link itself (see lib/qr-url).
//
// Capture-phase document listener mirrors InAppBrowserBlocker; the two never overlap — that one only
// runs in restricted in-app browsers, this one only on desktop (≥1024px). Click tracking happens
// before the desktop gate, so mobile taps are tracked too and then navigate.
//
// `label` is passed in rather than read from next-intl: /lesson/[id] lives outside the [locale] group
// (no translation context there) and mounts this with its own local copy map.
export default function DownloadQRInterceptor({ label }: { label: string }) {
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [waitlist, setWaitlist] = useState<AndroidWaitlistTarget | null>(null);

  const handleClick = useCallback((e: MouseEvent) => {
    // Leave new-tab / modified / non-primary clicks alone.
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const anchor = (e.target as HTMLElement).closest("a");
    const href = anchor?.getAttribute("href") ?? "";
    const isDownload = href.startsWith("/download");
    if (!isDownload) return;

    const { surface, lesson_id: path_lesson_id } = describePage(window.location.pathname);
    // Prefer the CTA's ?l= (always the full id): the path can be the 8-char share prefix, which
    // the click report rejects.
    const lesson_id = new URLSearchParams(href.split("?")[1] ?? "").get("l") || path_lesson_id;
    // The lesson page's CTA carries ?l=<lesson_id>; split it off or it lands in the slug.
    const tutor_slug = href.slice("/download/".length).split("?")[0];
    const android = isAndroid();
    const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
    const showQR = isDownload && isDesktop && !android;

    posthog.capture("study_cta_clicked", {
      surface,
      tutor_slug,
      lesson_id,
      href,
      mode: android ? "android_waitlist" : showQR ? "qr" : "navigate",
    });

    if (android) {
      e.preventDefault();
      e.stopPropagation();
      setWaitlist({ tutor_slug, surface });
      return;
    }

    if (!showQR) return;
    e.preventDefault();
    e.stopPropagation();

    // Undefined before posthog.init resolves — buildQrUrl omits it rather than baking "undefined" in.
    const sid = posthog.get_distinct_id();
    // DesktopCTA's control arm marks its anchor so the modal's scans carry the arm too.
    const variant = (anchor?.dataset.ctaVariant as DesktopCtaVariant | undefined) ?? null;
    setQrUrl(buildQrUrl({ tutor_slug, surface, sid, lesson_id, variant }));
  }, []);

  useEffect(() => {
    document.addEventListener("click", handleClick, { capture: true });
    return () => document.removeEventListener("click", handleClick, { capture: true });
  }, [handleClick]);

  // Android store hops (middleware's storeRedirect: a scanned QR, /download/<slug>, /app…) land here
  // with ?waitlist=<tutor slug | 1>&from=<link>. Open the same form an Android tap opens, and drop the
  // params so a refresh or a share doesn't reopen it. Runs before PostHogProvider's init (child effects
  // run first), so the replaceState fires no extra pageview and the capture waits one task.
  useEffect(() => {
    const url = new URL(window.location.href);
    const slug = url.searchParams.get("waitlist");
    if (slug === null || !isAndroid()) return;
    const from = url.searchParams.get("from") ?? "unknown";
    url.searchParams.delete("waitlist");
    url.searchParams.delete("from");
    window.history.replaceState(window.history.state, "", url);

    const { surface, lesson_id } = describePage(window.location.pathname);
    const tutor_slug = slug === "1" ? "" : slug;
    setTimeout(() => posthog.capture("android_waitlist_opened", { from, surface, tutor_slug, lesson_id }), 0);
    setWaitlist({ tutor_slug, surface, from });
  }, []);

  return (
    <>
      <AndroidWaitlistOverlay target={waitlist} onClose={() => setWaitlist(null)} />
      <QRModal url={qrUrl} title={label} onClose={() => setQrUrl(null)} />
    </>
  );
}
