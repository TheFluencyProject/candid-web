// Keyframe tracks for the home's animated phones (ProgressPhone, FocusModePhone, HanjaPhone), ported from the
// mesh-mockups' tl() helper so every beat keeps the mockup's exact times and easing. Each track is a CSS
// @keyframes (no JS per frame); the component renders timeline.css() in a <style> and the section's observer
// starts and pauses them with animation-play-state.
// Units: "12u" in a value = 12 iOS points of the 393pt screen (var(--pt), set per phone in globals.css).

import type { CSSProperties } from "react";

export type Stop = [number, string];

// Ease the segment after a stop: append to that stop's css (the mockups' SP / EO / EI suffixes).
export const ease = (curve: string) => `;animation-timing-function:${curve}`;

// "12u" → calc(12 * var(--pt)), as the mockups' cx() did.
export const pt = (css: string) => css.replace(/(-?\d*\.?\d+)u\b/g, "calc($1 * var(--pt))");
export const u = (n: number) => `calc(${n} * var(--pt))`;

export class Timeline {
  private n = 0;
  private frames: string[] = [];

  // loop: repeats every `dur` s (stops clamped into it). Otherwise plays once over `dur` s and holds its last
  // frame; stops at or after `dur` (the mockups' loop-reset stops) are dropped, as once.html's tl() did.
  // start: a loop's first frame, in s (a negative delay), so a phone that hasn't started yet holds a full frame.
  constructor(private prefix: string, private dur: number, private loop: boolean, private start = 0) {}

  tl(stops: Stop[], timing = "cubic-bezier(.4,0,.2,1)"): CSSProperties {
    const D = this.dur;
    let s: Stop[] = this.loop ? stops.map(([t, p]) => [Math.max(0, Math.min(D, t)), p]) : stops.filter(([t]) => t < D).map(([t, p]) => [Math.max(0, t), p]);
    if (!s.length) s = [[0, stops[0][1]]];
    if (s[0][0] > 0) s.unshift([0, s[0][1]]);
    if (s[s.length - 1][0] < D) s.push([D, s[s.length - 1][1]]);
    const name = `${this.prefix}-k${this.n++}`;
    this.frames.push(`@keyframes ${name}{${s.map(([t, p]) => `${((t / D) * 100).toFixed(3)}%{${pt(p)}}`).join("")}}`);
    return { animation: `${name} ${D}s ${timing}${this.start ? ` -${this.start}s` : ""} ${this.loop ? "infinite" : "1 both"}` };
  }

  css(): string {
    return this.frames.join("\n");
  }
}
