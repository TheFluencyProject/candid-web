"use client";

import { useRef } from "react";
import { SCREEN_STYLE, StatusIcons } from "@/components/PhoneClipHero";

// Each landing section has its own accent (Adam 12/05): Hanja is orange, on its tag, Try button and in its phone.
const ORANGE = "#FFC48A";
import DownloadCta from "@/components/DownloadCta";
import { Timeline, ease, u, type Stop } from "@/lib/keyframes";
import { usePhoneClock } from "@/lib/use-phone-clock";

// Home "Hanja": the app's word sheet floats over the phone from the first frame and cycles 3 words × 3 roots, one root
// lit at a time, "Words with __" swapping to that root's words; behind it, each word's line as a paused frame.
// Mockup tmp/mesh-mockups/hanja/web3.html W1 (?ctx=W1, g3.js scene3 + U1's roomy spacing), plan
// plans/landing-progress-focus-hanja-sections-2026-12-04.md. Never draws a hanja character: each syllable sits
// over its meaning (Adam 11/30). Loops while on screen, pauses off it.
// Positions are the mockup's, in iOS points (u) of the 393pt screen; classes are .hj-* in globals.css.

const LOOP = 27; // 3 words × 3 roots × 3 s
const SEG = LOOP / 3, ROOT = SEG / 3;
const START = 1.5; // the loop's first frame: word 1, root 1 lit, its three words in
const SP = ease("cubic-bezier(.34,1.56,.64,1)");
const EO = ease("cubic-bezier(.2,.8,.2,1)");
const EI = ease("cubic-bezier(.6,0,.9,.4)");
const ON = "opacity:1;transform:none";

export type HanjaSheetWord = {
  ko: string;
  emoji: string;
  gloss: string;
  img: string;
  pos: string;
  roots: { syl: string; meaning: string; title: string; words: [string, string][] }[]; // title = "Words with 지", localized
};

type Props = { tag: string; title: string; subtitle: string; ctaLabel: string; ctaHref?: string; tracking: string; words: HanjaSheetWord[] };

// Word k's three root windows: [root, lit from, lit until].
const beats = (k: number) => [0, 1, 2].map((j) => [j, k * SEG + j * ROOT + (j ? 0 : 0.15), j < 2 ? k * SEG + (j + 1) * ROOT : (k + 1) * SEG - 0.6] as const);
// Word k's window on the loop: in over [a0, a1], out over [b0, b1].
const seg = (k: number): [number, number, number, number] => { const s = k * SEG, e = s + SEG; return [s - 0.3, s, e - 0.6, e - 0.3]; };

export default function HanjaPhone({ tag, title, subtitle, ctaLabel, ctaHref, tracking, words }: Props) {
  const phoneRef = useRef<HTMLDivElement>(null);
  // The loop starts 1.5 s in (the first word, its first root lit, its words listed), so the sheet isn't half empty
  // while it waits to be scrolled to; reduced motion holds that same frame (currentTime 0 = loop time START).
  usePhoneClock(phoneRef, { runClass: "hj-run", loop: true, still: 0 });

  const tl = new Timeline("hj", LOOP, true, START);
  // In over [a0, a1], hold, out over [b0, b1]; a0 < 0 wraps the fade-in to the loop's end (the first word).
  const win = (a0: number, a1: number, b0: number, b1: number, offIn = "opacity:0", offOut = offIn, ein = "", eout = "") => {
    const st: Stop[] = a0 >= 0 ? [[a0, offIn + ein], [a1, ON], [b0, ON + eout], [b1, offOut]] : [[0, ON], [b0, ON + eout], [b1, offOut], [LOOP + a0, offIn + ein], [LOOP + a1, ON]];
    return tl.tl(st);
  };

  return (
    // Full-width outer box: clips the sheet where it sticks out past the phone at the viewport's edge, not the grid's.
    <section className="hj-sec">
      <div className="sd-sec hj-grid">
        <div className="sd-copy">
          <span className="sd-tag" style={{ ["--a" as string]: ORANGE }}>
            {/* 字 (character), bold sans (pick K2): the tag's icon, the one character the site draws */}
            <span className="hj-gl" aria-hidden>字</span>
            {tag}
          </span>
          <h2>{title}</h2>
          <p className="sd-sub">{subtitle}</p>
          <DownloadCta label={ctaLabel} tracking={tracking} className="mt-6" href={ctaHref} color={ORANGE} />
        </div>
        <div className="hj-phone-wrap">
          <div ref={phoneRef} className="hj-phone" role="img" aria-label={`${tag}: ${title}. ${subtitle}`} style={{ ["--a" as string]: ORANGE }}>
            <div className="hj-screen" style={SCREEN_STYLE}>
              {/* each line's paused frame: the first always under, each later one fades in over it */}
              {words.map((w, k) => {
                const s = k * SEG;
                const st = k === 0 ? undefined : k < words.length - 1 ? tl.tl([[s - 0.5, "opacity:0"], [s, "opacity:1"], [s + SEG, "opacity:1"], [s + SEG + 0.05, "opacity:0"]]) : tl.tl([[s - 0.5, "opacity:0"], [s, "opacity:1"], [LOOP - 0.55, "opacity:1"], [LOOP - 0.05, "opacity:0"]]);
                // eslint-disable-next-line @next/next/no-img-element
                return <img key={w.img} className="hj-frz" src={`/landing/hanja/${w.img}.webp`} alt="" draggable={false} style={{ objectPosition: w.pos, ...st }} />;
              })}
              <div className="hj-sct" />
              <div className="hj-dim" />
              <div className="hj-sb">
                <span>9:41</span>
                <StatusIcons />
              </div>
              <div className="hj-home" />
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/iphone-frame.png" alt="" draggable={false} className="hj-frame" />
            <div className="hj-pop">
              <div className="hj-z">
                <div className="hj-slab">
                  {words.map((w, k) => {
                    const [a0, a1, b0, b1] = seg(k);
                    return <span key={w.ko} className="hj-bem" style={win(a0 - 0.1, a1, b0, b1, "opacity:0;transform:scale(.55)", "opacity:0;transform:scale(.7)", SP, EI)}>{w.emoji}</span>;
                  })}
                  <div className="hj-st">
                    {words.map((w, k) => (
                      <div key={w.ko} style={win(...seg(k), "opacity:0", "opacity:0", EO, EI)}>
                        <p className="hj-w" lang="ko">{w.ko}</p>
                        <p className="hj-e">{w.gloss}</p>
                      </div>
                    ))}
                  </div>
                  <div className="hj-st hj-bs">
                    {words.map((w, k) => {
                      const bt = beats(k);
                      return (
                        <div key={w.ko} className="hj-bw" style={win(...seg(k), "opacity:0", "opacity:0", EO, EI)}>
                          <div className="hj-b">
                            {w.roots.map((r, i) => {
                              const [, a, b] = bt[i];
                              return (
                                <span key={i} className="hj-c">
                                  <b className="hj-s" lang="ko">{r.syl}</b>
                                  <em className="hj-g">{r.meaning}</em>
                                  <span className="hj-hot" style={tl.tl([[a, "opacity:0"], [a + 0.35, "opacity:1"], [b, "opacity:1"], [b + 0.4, "opacity:0"]])}>
                                    <span>
                                      <b className="hj-s" lang="ko">{r.syl}</b>
                                      <em className="hj-g">{r.meaning}</em>
                                    </span>
                                  </span>
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="hj-rel">
                    {words.map((w, k) =>
                      beats(k).map(([i, a, b]) => {
                        const r = w.roots[i];
                        const last = i === 2;
                        const hold = last ? b + 0.3 : b - 0.1, gone = last ? b + 0.31 : b + 0.2;
                        return (
                          <div key={`${w.ko}-${i}`} className="hj-wl" style={tl.tl([[a + 0.1, "opacity:0"], [a + 0.4, "opacity:1"], [hold, "opacity:1"], [gone, "opacity:0"]])}>
                            <p className="hj-wt">{r.title}</p>
                            {r.words.slice(0, 3).map(([lemma, gloss], j) => {
                              const at = lemma.indexOf(r.syl);
                              return (
                                <div key={lemma} className="hj-rr" style={tl.tl([[a + 0.3 + j * 0.14, `opacity:0;transform:translateX(-14u)${EO}`], [a + 0.7 + j * 0.14, ON], [hold, ON], [gone, "opacity:0;transform:none"]])}>
                                  <span className="hj-rl" lang="ko">
                                    {lemma.slice(0, at)}
                                    <u>{r.syl}</u>
                                    {lemma.slice(at + r.syl.length)}
                                  </span>
                                  <span className="hj-rg">{gloss}</span>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
            <style dangerouslySetInnerHTML={{ __html: tl.css() }} />
          </div>
        </div>
      </div>
    </section>
  );
}
