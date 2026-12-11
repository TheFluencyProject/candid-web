"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

export default function TutorNavbar({
  sentinelId,
  downloadUrl,
  alwaysWhite,
  mobileDark,
  rightElement,
  revealRightOnScroll,
}: {
  sentinelId: string;
  downloadUrl: string;
  alwaysWhite?: boolean;
  /** Force dark wordmark on mobile even when alwaysWhite is true. */
  mobileDark?: boolean;
  rightElement?: React.ReactNode;
  /** Hide rightElement until the hero sentinel scrolls out of view, then fade it in. */
  revealRightOnScroll?: boolean;
}) {
  const [pastHero, setPastHero] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const sentinel = document.getElementById(sentinelId);
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setPastHero(!entry.isIntersecting);
      },
      { threshold: 0 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [sentinelId]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const showWhite = alwaysWhite || pastHero || scrolled;
  // When mobileDark is active and still in the hero, CSS overrides force dark
  // on mobile — no JS media query needed, so no white flash on hydration.
  // Once the solid bar shows, the wordmark sits on #18181C, so it goes white even over a white hero.
  const mobileDarkActive = mobileDark && !pastHero && !scrolled;
  const showBg = scrolled;

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 px-4 md:px-8 py-3 transition-[background-color] duration-300"
      style={{
        height: "var(--navbar-height, 64px)",
        // Solid page color, no blur — same as ScrollNav (Adam 12/02).
        backgroundColor: showBg ? "#18181C" : "transparent",
      }}
    >
      <div className="flex justify-between items-center h-full">
        <a href="/" className="relative flex items-center" style={{ width: 80, height: 21 }}>
          <Image
            src="/wordmark-dark.svg"
            alt="Candid"
            width={80}
            height={21}
            className={`absolute inset-0 transition-opacity duration-500${mobileDarkActive ? " max-lg:!opacity-100" : ""}`}
            style={{ opacity: showWhite ? 0 : 1 }}
            priority
          />
          <Image
            src="/wordmark-white.svg"
            alt="Candid"
            width={80}
            height={21}
            className={`absolute inset-0 transition-opacity duration-500${mobileDarkActive ? " max-lg:!opacity-0" : ""}`}
            style={{ opacity: showWhite ? 1 : 0 }}
            priority
          />
        </a>
        {revealRightOnScroll ? (
          // Revealed top-right only after the hero CTA scrolls out of view.
          <div
            className="transition-opacity duration-300"
            style={{ opacity: pastHero ? 1 : 0, pointerEvents: pastHero ? "auto" : "none" }}
          >
            {rightElement}
          </div>
        ) : (
          rightElement ?? (
            <a href={downloadUrl} rel="nofollow">
              <Image
                src="/download.svg"
                alt="Download on the App Store"
                width={120}
                height={40}
                priority
              />
            </a>
          )
        )}
      </div>
    </nav>
  );
}
