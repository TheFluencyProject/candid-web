"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

type Slide = { src: string; width: number; height: number; alt: string };

const CARD_HEIGHT = 288;
const EDGE = "max(24px, calc((100vw - 720px) / 2 + 24px))";

// A row of screenshots you swipe through, like an App Store screenshot row. Cards are at most 72% of
// the screen on phones, so a good chunk of the next one always peeks in from the right. The row
// breaks out of the text column to span the whole screen, with its first card lined up with the text.
// Touch and trackpad use native scroll + snap; a mouse can drag the row, and clicking a card that's
// partly off-screen scrolls it into view.
export default function FeedbackCarousel({ slides }: { slides: Slide[] }) {
  // The track is `relative`, so each card's offsetLeft is measured from the track's edge.
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean; dx: number; start: number } | null>(null);
  // Instagram-style dots under the row: which card is in front, and whether there's anything to swipe.
  const [active, setActive] = useState(0);
  const [scrollable, setScrollable] = useState(false);

  const snap_to = (card: HTMLElement) => {
    const track = trackRef.current;
    if (!track) return;
    const pad = parseFloat(getComputedStyle(track).paddingLeft) || 0;
    track.scrollTo({ left: card.offsetLeft - pad, behavior: "smooth" });
  };

  const nearest_card = () => {
    const track = trackRef.current;
    if (!track) return null;
    const pad = parseFloat(getComputedStyle(track).paddingLeft) || 0;
    const cards = Array.from(track.children) as HTMLElement[];
    return cards.reduce((best, c) =>
      Math.abs(c.offsetLeft - pad - track.scrollLeft) < Math.abs(best.offsetLeft - pad - track.scrollLeft) ? c : best,
    );
  };

  // At the far right the last card can't reach the snap line, so the end of the scroll counts as the last card.
  const current_index = () => {
    const track = trackRef.current;
    const card = nearest_card();
    if (!track || !card) return 0;
    const at_end = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
    return at_end ? track.children.length - 1 : Array.from(track.children).indexOf(card);
  };

  const update_active = () => setActive(current_index());

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => setScrollable(track.scrollWidth > track.clientWidth + 1);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const on_pointer_down = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !trackRef.current) return;
    drag.current = { x: e.clientX, left: trackRef.current.scrollLeft, moved: false, dx: 0, start: current_index() };
  };

  const on_pointer_move = (e: React.PointerEvent) => {
    const track = trackRef.current;
    const d = drag.current;
    if (!d || !track) return;
    const dx = e.clientX - d.x;
    d.dx = dx;
    if (!d.moved && Math.abs(dx) < 5) return;
    if (!d.moved) {
      d.moved = true;
      track.style.scrollSnapType = "none";
      track.setPointerCapture(e.pointerId);
    }
    track.scrollLeft = d.left - dx;
  };

  const end_drag = () => {
    const track = trackRef.current;
    const d = drag.current;
    drag.current = null;
    if (!d?.moved || !track) return;
    // Snapping to the nearest card took a half-card drag (~230px) to move on, so short drags sprang
    // back. Now a drag of 30px+ that's still nearest the starting card moves one card its way.
    const cards = Array.from(track.children) as HTMLElement[];
    const near = current_index();
    const i = near !== d.start || Math.abs(d.dx) < 30
      ? near
      : Math.min(Math.max(d.start + (d.dx < 0 ? 1 : -1), 0), cards.length - 1);
    snap_to(cards[i]);
    // Turn snap back on once the smooth scroll has settled.
    setTimeout(() => { track.style.scrollSnapType = ""; }, 400);
    // Swallow the click that follows a drag.
    track.addEventListener("click", (ev) => ev.stopPropagation(), { capture: true, once: true });
  };

  return (
    <>
    <div
      ref={trackRef}
      onScroll={update_active}
      onPointerDown={on_pointer_down}
      onPointerMove={on_pointer_move}
      onPointerUp={end_drag}
      onPointerCancel={end_drag}
      className="relative mt-1 flex w-screen items-start gap-3 overflow-x-auto snap-x snap-mandatory pt-2 pb-5 cursor-grab active:cursor-grabbing select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      // Full-bleed: centered on the screen; padding = where the 720px column's text starts.
      style={{ marginLeft: "calc(50% - 50vw)", paddingInline: EDGE, scrollPaddingInline: EDGE }}
    >
      {slides.map((s) => (
        <div
          key={s.src}
          onClick={(e) => snap_to(e.currentTarget)}
          className="shrink-0 snap-start overflow-hidden rounded-xl bg-black/30 ring-1 ring-inset ring-white/15 shadow-[0_4px_14px_rgba(0,0,0,0.55)]"
          style={{ aspectRatio: `${s.width} / ${s.height}`, width: `min(72vw, ${Math.round((s.width / s.height) * CARD_HEIGHT)}px)` }}
        >
          <Image
            src={s.src}
            alt={s.alt}
            width={s.width}
            height={s.height}
            draggable={false}
            // Only 4 small screenshots: fetch them all with the page, so the next card is ready before
            // it's swiped in (lazy-loaded, Firefox fetched an off-screen card only as it scrolled into view).
            loading="eager"
            sizes="(min-width: 768px) 700px, 72vw"
            className="h-full w-full object-cover"
          />
        </div>
      ))}
    </div>
    {scrollable && (
      <div className="-mt-2 mb-2 flex justify-center gap-1.5" aria-hidden>
        {slides.map((s, i) => (
          <button
            key={s.src}
            type="button"
            tabIndex={-1}
            onClick={() => {
              const card = trackRef.current?.children[i];
              if (card) snap_to(card as HTMLElement);
            }}
            className={`h-1.5 w-1.5 rounded-full transition-colors ${i === active ? "bg-white" : "bg-white/30"}`}
          />
        ))}
      </div>
    )}
    </>
  );
}
