"use client";

import { useRef } from "react";
import { ACCENT, SCREEN_STYLE, StatusIcons } from "@/components/PhoneClipHero";
import DownloadCta from "@/components/DownloadCta";
import { Timeline, ease, u } from "@/lib/keyframes";
import { usePhoneClock } from "@/lib/use-phone-clock";
import { KNOWN, LEARNING, MONTH_TICKS } from "@/lib/progress-curve";

// Home "Progress": the app's growth screen. A counter rolls up, the Learning (gold) and Known (mint) lines draw on over
// soft fills, the Saved words land under them. Mockup tmp/mesh-mockups/vocab-growth/bars.html W1 (?ctx=W1), plan
// plans/landing-progress-focus-hanja-sections-2026-12-04.md. Plays once when scrolled to and holds (Q3).
// Positions are the mockup's, in iOS points (u) of the 393pt screen; classes are .pg-* in globals.css.

const DUR = 3.2; // the last beat (Known's end dot) lands at 2.9 s
const EO = ease("cubic-bezier(.2,.8,.2,1)");
const GOLD = "#FFEC73"; // the app's VocabStanding.learning (rgb 1 / .925 / .45)
const DRAW_A = 0.45, DRAW_D = 2.3; // the lines draw on over this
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
  const phoneRef = useRef<HTMLDivElement>(null);
  usePhoneClock(phoneRef, { runClass: "pg-run", loop: false, still: DUR });

  const tl = new Timeline("pg", DUR, false);
  const fadeIn = (a: number, d = 0.3) => tl.tl([[a, "opacity:0"], [a + d, "opacity:1"]]);
  const rise = (a: number, dy: number) => tl.tl([[a, `opacity:0;transform:translateY(${dy}u)${EO}`], [a + 0.45, "opacity:1;transform:none"]]);

  // Odometer: each digit's strip (0–9 twice) rolls up to it; the leftmost digit lands last.
  const [before, num, after] = count;
  const last = num.length - 1;
  const odo = [...num].map((ch, i) =>
    /\d/.test(ch) ? (
      <span key={i} className="pg-od">
        <span className="pg-ods" style={tl.tl([[0.45, `transform:translateY(0)${EO}`], [0.45 + 1.7 + (last - i) * 0.06, `transform:translateY(-${10 + +ch}em)`]])}>
          {Array.from({ length: 20 }, (_, j) => <b key={j}>{j % 10}</b>)}
        </span>
      </span>
    ) : (
      <span key={i} className="pg-oc">{ch}</span>
    )
  );

  const series = [
    { key: "L", vals: LEARNING, color: GOLD },
    { key: "K", vals: KNOWN, color: ACCENT },
  ];

  return (
    <section className="sd-sec pg-sec">
      <div className="sd-copy">
        <span className="sd-tag" style={{ ["--a" as string]: ACCENT }}>
          {/* Phosphor chart-line-up (fill) */}
          <svg viewBox="0 0 256 256" aria-hidden>
            <path d="M208,32H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32Zm-21.66,61.66-48,48a8,8,0,0,1-11.32,0L104,118.63l-26.34,26.34a8,8,0,0,1-11.32-11.31l32-32a8,8,0,0,1,11.32,0L133,124.69l42.34-42.35a8,8,0,0,1,11.32,11.32Z" />
          </svg>
          {tag}
        </span>
        <h2>{title}</h2>
        <p className="sd-sub">{subtitle}</p>
        <DownloadCta label={ctaLabel} tracking={tracking} className="mt-6" href={ctaHref} />
      </div>
      <div className="pg-phone-wrap">
        <div ref={phoneRef} className="pg-phone" role="img" aria-label={`${tag}: ${title}. ${subtitle}`}>
          <div className="pg-screen" style={SCREEN_STYLE}>
            <div className="pg-sb">
              <span>9:41</span>
              <StatusIcons />
            </div>
            <div style={fadeIn(0.1)}>
              <div className="pg-hdr">
                <span className="pg-cbtn">
                  <svg viewBox="0 0 10 18" aria-hidden><path d="M8.5 1.5L1.5 9l7 7.5" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
                <span className="pg-ht">{screenTitle}</span>
                <span className="pg-cbtn pg-r">
                  <svg viewBox="0 0 24 6" aria-hidden><circle cx="3" cy="3" r="2.6" fill="currentColor" /><circle cx="12" cy="3" r="2.6" fill="currentColor" /><circle cx="21" cy="3" r="2.6" fill="currentColor" /></svg>
                </span>
              </div>
            </div>
            <div className="pg-ctr" style={{ top: u(116), ...rise(0.25, 10) }}>
              <div className="pg-num">
                {before.trim() && <span className="pg-unit pg-pre">{before.trim()}</span>}
                <span className="pg-n">{odo}</span>
                {after.trim() && <span className={`pg-unit${/^\s/.test(after) ? " pg-post" : " pg-tight"}`}>{after.trim()}</span>}
              </div>
            </div>
            <div className="pg-leg" style={{ left: u(CH.l), top: u(198), ...fadeIn(0.3) }}>
              <span style={{ ["--c" as string]: GOLD }}><i />{learning}</span>
              <span style={{ ["--c" as string]: ACCENT }}><i />{known}</span>
            </div>
            <div className="pg-chart" style={{ left: u(CH.l), top: u(CH.top), width: u(CH.w), height: u(CH.h), ...fadeIn(0.3) }}>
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
                      <path d={d} pathLength={1} fill="none" stroke={s.color} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" style={{ strokeDasharray: "1 1", ...tl.tl([[DRAW_A, "stroke-dashoffset:1"], [DRAW_A + DRAW_D, "stroke-dashoffset:0"]], "cubic-bezier(.45,.05,.35,1)") }} />
                      <circle cx={ex.toFixed(1)} cy={ey.toFixed(1)} r="4.8" fill={s.color} style={fadeIn(DRAW_A + DRAW_D - 0.1, 0.25)} />
                    </g>
                  );
                })}
              </svg>
            </div>
            <div className="pg-months" style={{ left: u(CH.l), top: u(CH.top + CH.h + 10), width: u(CH.w), ...fadeIn(0.4) }}>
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
