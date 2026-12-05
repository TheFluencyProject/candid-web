"use client";

import { useRef } from "react";
import { SCREEN_STYLE, StatusIcons } from "@/components/PhoneClipHero";

// Each landing section has its own accent (Adam 12/05): Focus Mode is purple, on its tag, Try button and in its phone.
const PURPLE = "#C9B8FF";
import DownloadCta from "@/components/DownloadCta";
import { Timeline, ease, u } from "@/lib/keyframes";
import { usePhoneClock } from "@/lib/use-phone-clock";

// Home "Focus Mode": a ring (the section color) fills around the Candid icon, the icon flips over to a filled circle with a check,
// then TikTok, Candy Crush and Tinder unlock. Mockup tmp/mesh-mockups/focus-mode/once.html Y2 (?ctx=Y2, gx.js),
// plan plans/landing-progress-focus-hanja-sections-2026-12-04.md. Plays ONCE when scrolled to and holds the last
// frame (Adam 12/04: "it shouldn't repeat endlessly, it should just do it once and be done"). No replay.
// Positions are the mockup's, in iOS points (u) of the 393pt screen; classes are .fm-* in globals.css.

const ONE = 4.5;
const F0 = 0.5, F1 = 1.7, TC = 1.75, TU = 2.55; // ring fills 1.2 s → flip to the check → apps unlock 0.8 s later
const RY = 370, AY = 540, CS = 108; // ring/Candid center, apps row center, Candid size
const EO = ease("cubic-bezier(.2,.8,.2,1)");
const EI = ease("cubic-bezier(.6,0,.9,.4)");
const GRAY = "filter:grayscale(1) brightness(.42)";
const APPS = ["tiktok", "candycrush", "tinder"]; // public/landing/focus/<name>.webp (App Store artwork)
const RING = { d: 156, w: 6 };
const R = (RING.d - RING.w) / 2;
const L = (2 * Math.PI * R).toFixed(1);
const FLIP = (deg: number) => `transform:perspective(600u) rotateY(${deg}deg)`;

type Props = { tag: string; title: string; subtitle: string; ctaLabel: string; ctaHref?: string; tracking: string };

export default function FocusModePhone({ tag, title, subtitle, ctaLabel, ctaHref, tracking }: Props) {
  const phoneRef = useRef<HTMLDivElement>(null);
  usePhoneClock(phoneRef, { runClass: "fm-run", loop: false, still: ONE });

  const tl = new Timeline("fm", ONE, false);
  const s = 74, gap = 28, x0 = 196.5 - (3 * s + 2 * gap) / 2;

  return (
    <section className="sd-sec fm-sec">
      <div className="sd-copy">
        <span className="sd-tag" style={{ ["--a" as string]: PURPLE }}>
          {/* Phosphor shield (fill) */}
          <svg viewBox="0 0 256 256" aria-hidden>
            <path d="M224,56v56c0,52.72-25.52,84.67-46.93,102.19-23.06,18.86-46,25.27-47,25.53a8,8,0,0,1-4.2,0c-1-.26-23.91-6.67-47-25.53C57.52,196.67,32,164.72,32,112V56A16,16,0,0,1,48,40H208A16,16,0,0,1,224,56Z" />
          </svg>
          {tag}
        </span>
        <h2>{title}</h2>
        <p className="sd-sub">{subtitle}</p>
        <DownloadCta label={ctaLabel} tracking={tracking} className="mt-6" href={ctaHref} color={PURPLE} />
      </div>
      <div className="fm-phone-wrap">
        <div ref={phoneRef} className="fm-phone" role="img" aria-label={`${tag}: ${title}. ${subtitle}`}>
          <div className="fm-screen" style={{ ...SCREEN_STYLE, ["--a" as string]: PURPLE }}>
            <div className="fm-bg" />
            {/* the ring fills, then fades as Candid flips */}
            <span className="fm-layer" style={{ transformOrigin: `${u(196.5)} ${u(RY)}`, ...tl.tl([[TC - 0.05, "opacity:1"], [TC + 0.2, "opacity:0"]]) }}>
              <svg className="fm-ring" viewBox={`0 0 ${RING.d} ${RING.d}`} style={{ left: u(196.5 - RING.d / 2), top: u(RY - RING.d / 2), width: u(RING.d), height: u(RING.d) }} aria-hidden>
                <circle cx={RING.d / 2} cy={RING.d / 2} r={R} fill="none" stroke="rgba(255,255,255,.11)" strokeWidth={RING.w} />
                <circle cx={RING.d / 2} cy={RING.d / 2} r={R} fill="none" stroke="var(--a)" strokeWidth={RING.w} strokeLinecap="round" strokeDasharray={`${L} ${L}`} transform={`rotate(-90 ${RING.d / 2} ${RING.d / 2})`} style={tl.tl([[F0, `stroke-dashoffset:${L}`], [F1, "stroke-dashoffset:0"]], "cubic-bezier(.45,.05,.55,.95)")} />
              </svg>
            </span>
            {/* Candid turns away on Y… */}
            <span className="fm-layer" style={{ zIndex: 3, transformOrigin: `${u(196.5)} ${u(RY)}`, ...tl.tl([[TC, `${FLIP(0)};opacity:1${EI}`], [TC + 0.2, `${FLIP(90)};opacity:1`], [TC + 0.21, `${FLIP(90)};opacity:0`]]) }}>
              <span className="fm-ap" style={{ left: u(196.5 - CS / 2), top: u(RY - CS / 2), ["--s" as string]: u(CS) }}>
                <span className="fm-api">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/app-icon.png" alt="" draggable={false} />
                </span>
              </span>
            </span>
            {/* …and its back face, a filled circle, turns in and a check draws on (12/04: "a circle not square") */}
            <span className="fm-tile" style={{ left: u(196.5 - CS / 2), top: u(RY - CS / 2), width: u(CS), height: u(CS), ...tl.tl([[TC + 0.2, `${FLIP(-90)};opacity:0`], [TC + 0.21, `${FLIP(-90)};opacity:1${EO}`], [TC + 0.5, `${FLIP(0)};opacity:1`]]) }}>
              <span className="fm-chk">
                <svg viewBox="0 0 30 30" aria-hidden>
                  <path d="M8.7 15.6l4.3 4.2 8.4-9" fill="none" stroke="#141615" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="20" style={tl.tl([[TC + 0.3, `stroke-dashoffset:20${EO}`], [TC + 0.75, "stroke-dashoffset:0"]])} />
                </svg>
              </span>
            </span>
            {/* the three apps: gray + lock, then color and the lock opens; no size change (Adam 12/05) */}
            {APPS.map((n, i) => (
              <span key={n} className="fm-ap" style={{ left: u(x0 + i * (s + gap)), top: u(AY - s / 2), ["--s" as string]: u(s) }}>
                <span className="fm-api">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/landing/focus/${n}.webp`} alt="" draggable={false} style={tl.tl([[TU, GRAY], [TU + 0.3, "filter:grayscale(0) brightness(1)"]])} />
                  <i className="fm-bd">
                    <span style={tl.tl([[TU, "opacity:1"], [TU + 0.05, "opacity:0"]], "linear")}>
                      <svg viewBox="0 0 20 26" aria-hidden><path d="M4.7 11.5V7.7a5.3 5.3 0 0 1 10.6 0v3.8" fill="none" stroke="currentColor" strokeWidth="2.8" /><rect x="1" y="10.2" width="18" height="14.8" rx="3.4" fill="currentColor" /></svg>
                    </span>
                    <span className="fm-open" style={tl.tl([[TU, "opacity:0"], [TU + 0.05, "opacity:1"]], "linear")}>
                      <svg viewBox="0 0 28 26" aria-hidden><path d="M12.7 11.5V6.7a5.3 5.3 0 0 1 10.6 0v2.3" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" /><rect x="1" y="10.2" width="18" height="14.8" rx="3.4" fill="currentColor" /></svg>
                    </span>
                  </i>
                </span>
              </span>
            ))}
            <div className="fm-sb">
              <span>9:41</span>
              <StatusIcons />
            </div>
            <div className="fm-home" />
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/iphone-frame.png" alt="" draggable={false} className="fm-frame" />
          <style dangerouslySetInnerHTML={{ __html: tl.css() }} />
        </div>
      </div>
    </section>
  );
}
