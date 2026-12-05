import { useEffect, type RefObject } from "react";

// Starts a phone's keyframe tracks (lib/keyframes.ts) once it is half on screen and its images are in, so nothing
// pops in mid-beat. Until then globals.css holds every track paused on its first frame.
// loop: false = plays once and holds its last frame. loop: true = runs only while on screen.
// still: the time (s) shown instead under prefers-reduced-motion.
// threshold: how much of the phone must be on screen to start (default half).
export function usePhoneClock(ref: RefObject<HTMLElement | null>, { runClass, loop, still, threshold = 0.5 }: { runClass: string; loop: boolean; still: number; threshold?: number }) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (const a of el.getAnimations({ subtree: true })) {
        a.pause();
        a.currentTime = still * 1000;
      }
      return;
    }
    let visible = false;
    let loaded = false;
    let started = false;
    const sync = () => {
      if (!loaded) return;
      if (loop) el.classList.toggle(runClass, visible);
      else if (visible && !started) {
        started = true;
        el.classList.add(runClass);
      }
    };
    let alive = true;
    const imgs = [...el.querySelectorAll("img")];
    Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => { i.addEventListener("load", r, { once: true }); i.addEventListener("error", r, { once: true }); })))).then(() => {
      if (!alive) return;
      loaded = true;
      sync();
    });
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { threshold });
    io.observe(el);
    return () => {
      alive = false;
      io.disconnect();
    };
  }, [ref, runClass, loop, still, threshold]);
}
