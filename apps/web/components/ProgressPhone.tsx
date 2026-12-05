"use client";

import { useEffect, useRef } from "react";
import { ACCENT, SCREEN_STYLE, StatusIcons } from "@/components/PhoneClipHero";
import DownloadCta from "@/components/DownloadCta";
import { Timeline, ease, u, type Stop } from "@/lib/keyframes";
import { usePhoneClock } from "@/lib/use-phone-clock";
import { KNOWN, LEARNING, MONTH_TICKS } from "@/lib/progress-curve";

// Home "Progress": the app's growth screen. A counter ticks up with the gold line's head, the Learning (gold) and Known (mint) lines draw on over
// soft fills, the Saved words land under them. Mockup tmp/mesh-mockups/vocab-growth/bars.html W1 (?ctx=W1), plan
// plans/landing-progress-focus-hanja-sections-2026-12-04.md. Plays once when scrolled to and holds (Q3).
// Positions are the mockup's, in iOS points (u) of the 393pt screen; classes are .pg-* in globals.css.

const K = 0.75; // every beat below runs at 0.75× its mockup time (Adam 12/05: "should all happen a bit faster")
const DUR = 3.2 * K; // the last beat (Known's end dot) lands at 2.9 × K s
const EO = ease("cubic-bezier(.2,.8,.2,1)");
const GOLD = "#FFEC73"; // the app's VocabStanding.learning (rgb 1 / .925 / .45); also this section's tag + Try button (Adam 12/05)
const DRAW_A = 0.15, DRAW_D = 2.3; // the lines draw on over this (start right away: Adam 12/05 "starts too slow")
const CH = { top: 228, l: 22, w: 349, h: 210 }; // the chart's box
const LIST_TOP = CH.top + CH.h + 26 + 46; // month axis, then a 46u gap before SAVED

export type ProgressRow = { ko: string; emoji: string; gloss: string; date: string };

type Props = {
  tag: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref?: string;
  tracking: string;
  // In-phone strings, already in the page's language (formatted on the server, so SSR and hydration agree).
  screenTitle: string;
  learning: string;
  known: string;
  saved: string;
  count: [string, string, string]; // text before the number, the number, text after ("", "1,706", " words")
  months: string[]; // one per MONTH_TICKS entry
  rows: ProgressRow[];
};

// Shared 0–1 scale, straight week-to-week segments (the mockup's npts / npath).
const pts = (vals: number[]) => vals.map((v, i): [number, number] => [(i / (vals.length - 1)) * CH.w, CH.h - v * (CH.h - 8)]);
const line = (p: [number, number][]) => "M" + p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L");

export default function ProgressPhone({ tag, title, subtitle, ctaLabel, ctaHref, tracking, screenTitle, learning, known, saved, count, months, rows }: Props) {
  const [before, num, after] = count;
  const phoneRef = useRef<HTMLDivElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const goldRef = useRef<SVGPathElement>(null);
  usePhoneClock(phoneRef, { runClass: "pg-run", loop: false, still: DUR, threshold: 0.2 }); // the phone is tall: start once a fifth is in view

  // The counter counts 0 → the total with the gold line: each frame it reads how much of the line is drawn and shows
  // the words at that point of the curve (Adam 12/05: "it doesn't actually count up from 1 to 1,706"). The server
  // renders the final number, so it is right without JS; the locale's grouping mark is taken from it ("1,706", "1.706").
  useEffect(() => {
    const phone = phoneRef.current, n = numRef.current, path = goldRef.current;
    if (!phone || !n || !path) return;
    const total = +num.replace(/\D/g, "");
    const sep = num.replace(/\d/g, "");
    const fmt = (k: number) => (sep ? String(k).replace(/\B(?=(\d{3})+(?!\d))/g, sep) : String(k));
    const len = path.getTotalLength();
    const y0 = path.getPointAtLength(0).y, y1 = path.getPointAtLength(len).y;
    let raf = 0;
    const tick = () => {
      const drawn = 1 - parseFloat(getComputedStyle(path).strokeDashoffset);
      const y = path.getPointAtLength(Math.max(0, Math.min(1, drawn)) * len).y;
      n.textContent = fmt(Math.round((total * (y0 - y)) / (y0 - y1)));
      if (drawn < 1 && phone.classList.contains("pg-run")) raf = requestAnimationFrame(tick);
    };
    const mo = new MutationObserver(() => { cancelAnimationFrame(raf); tick(); });
    mo.observe(phone, { attributes: true, attributeFilter: ["class"] });
    tick();
    return () => { mo.disconnect(); cancelAnimationFrame(raf); };
  }, [num]);

  const tl = new Timeline("pg", DUR, false);
  const at = (stops: Stop[], timing?: string) => tl.tl(stops.map(([t, p]): Stop => [t * K, p]), timing);
  const fadeIn = (a: number, d = 0.3) => at([[a, "opacity:0"], [a + d, "opacity:1"]]);
  const rise = (a: number, dy: number) => at([[a, `opacity:0;transform:translateY(${dy}u)${EO}`], [a + 0.45, "opacity:1;transform:none"]]);


  const series = [
    { key: "L", vals: LEARNING, color: GOLD },
    { key: "K", vals: KNOWN, color: ACCENT },
  ];

  return (
    <section className="sd-sec pg-sec">
      <div className="sd-copy">
        <span className="sd-tag" style={{ ["--a" as string]: GOLD }}>
          {/* Phosphor chart-line-up (fill) */}
          <svg viewBox="0 0 256 256" aria-hidden>
            <path d="M208,32H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32Zm-21.66,61.66-48,48a8,8,0,0,1-11.32,0L104,118.63l-26.34,26.34a8,8,0,0,1-11.32-11.31l32-32a8,8,0,0,1,11.32,0L133,124.69l42.34-42.35a8,8,0,0,1,11.32,11.32Z" />
          </svg>
          {tag}
        </span>
        <h2>{title}</h2>
        <p className="sd-sub">{subtitle}</p>
        <DownloadCta label={ctaLabel} tracking={tracking} className="mt-6" href={ctaHref} color={GOLD} />
      </div>
      <div className="pg-phone-wrap">
        <div ref={phoneRef} className="pg-phone" role="img" aria-label={`${tag}: ${title}. ${subtitle}`}>
          <div className="pg-screen" style={SCREEN_STYLE}>
            <div className="pg-sb">
              <span>9:41</span>
              <StatusIcons />
            </div>
            <div style={fadeIn(0)}>
              {/* title only: no back / more buttons (Adam 12/05: "remove the top left and right button") */}
              <div className="pg-hdr">
                <span className="pg-ht">{screenTitle}</span>
              </div>
            </div>
            <div className="pg-ctr" style={{ top: u(116), ...rise(0.05, 10) }}>
              <div className="pg-num">
                {before.trim() && <span className="pg-unit pg-pre">{before.trim()}</span>}
                <span ref={numRef} className="pg-n">{num}</span>
                {after.trim() && <span className={`pg-unit${/^\s/.test(after) ? " pg-post" : " pg-tight"}`}>{after.trim()}</span>}
              </div>
            </div>
            <div className="pg-leg" style={{ left: u(CH.l), top: u(198), ...fadeIn(0.05) }}>
              <span style={{ ["--c" as string]: GOLD }}><i />{learning}</span>
              <span style={{ ["--c" as string]: ACCENT }}><i />{known}</span>
            </div>
            <div className="pg-chart" style={{ left: u(CH.l), top: u(CH.top), width: u(CH.w), height: u(CH.h), ...fadeIn(0, 0.2) }}>
              <svg viewBox={`0 0 ${CH.w} ${CH.h}`} preserveAspectRatio="none" aria-hidden>
                <defs>
                  {series.map((s) => (
                    <linearGradient key={s.key} id={`pg-g${s.key}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor={s.color} stopOpacity=".26" />
                      <stop offset="1" stopColor={s.color} stopOpacity="0" />
                    </linearGradient>
                  ))}
                </defs>
                {[0, 0.5, 1].map((f) => (
                  <line key={f} x1="0" x2={CH.w} y1={(CH.h * f).toFixed(1)} y2={(CH.h * f).toFixed(1)} stroke={`rgba(255,255,255,${f === 1 ? 0.12 : 0.08})`} strokeWidth="1.2" strokeDasharray={f === 1 ? undefined : "4 5"} />
                ))}
                {series.map((s) => {
                  const p = pts(s.vals);
                  const d = line(p);
                  const [ex, ey] = p[p.length - 1];
                  return (
                    <g key={s.key}>
                      <path d={`${d} L${CH.w} ${CH.h} L0 ${CH.h} Z`} fill={`url(#pg-g${s.key})`} style={fadeIn(DRAW_A + DRAW_D * 0.55, 0.8)} />
                      <path ref={s.key === "L" ? goldRef : undefined} d={d} pathLength={1} fill="none" stroke={s.color} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" style={{ strokeDasharray: "1 1", ...at([[DRAW_A, "stroke-dashoffset:1"], [DRAW_A + DRAW_D, "stroke-dashoffset:0"]], "cubic-bezier(.25,.7,.35,1)") }} />
                      <circle cx={ex.toFixed(1)} cy={ey.toFixed(1)} r="4.8" fill={s.color} style={fadeIn(DRAW_A + DRAW_D - 0.1, 0.25)} />
                    </g>
                  );
                })}
              </svg>
            </div>
            <div className="pg-months" style={{ left: u(CH.l), top: u(CH.top + CH.h + 10), width: u(CH.w), ...fadeIn(0.1) }}>
              {MONTH_TICKS.map(([i], k) => (
                <span key={i} style={{ left: `${((i / (LEARNING.length - 1)) * 100).toFixed(1)}%` }}>{months[k]}</span>
              ))}
            </div>
            <div className="pg-list" style={{ top: u(LIST_TOP) }}>
              <p className="pg-lt" style={fadeIn(0.9)}>{saved}</p>
              {rows.map((r, i) => (
                <div key={r.ko} style={rise(1.0 + i * 0.07, 14)}>
                  <div className="pg-row">
                    <span className="pg-em">{r.emoji}</span>
                    <div>
                      <b lang="ko">{r.ko}</b>
                      <span>{r.gloss}</span>
                    </div>
                    <i>{r.date}</i>
                  </div>
                </div>
              ))}
            </div>
            <div className="pg-fade" />
            <div className="pg-home" />
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/iphone-frame.png" alt="" draggable={false} className="pg-frame" />
          <style dangerouslySetInnerHTML={{ __html: tl.css() }} />
        </div>
      </div>
    </section>
  );
}
