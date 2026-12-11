"use client";

import { Fragment, memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { MarketingClip } from "@/lib/api";
import { cover_position_x } from "@/lib/clip-crop";

// useLayoutEffect warns on the server; fall back to useEffect there (the seed it runs is client-only).
const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

// iOS AccentColor (display-p3 0x89/0xFF/0xB4) — the karaoke word sweep, by role not appearance.
const KARAOKE_ACCENT = "#89FFB4";

// Clips feel rushed at 1x. hls.js / seeks can reset the element's rate, so this is
// re-asserted on play() and every rAF tick (see below), not just set once.
const PLAYBACK_RATE = 0.8;

// Mux Data env key — public/client-safe (like the PostHog key). From Mux → Settings → Data. Empty = off.
const MUX_DATA_ENV_KEY = "cgtcg54i9amt7o6nidcm9g8di";
// Sample ~15% of page loads (rolled once): the always-on marquee would otherwise log a Mux view on
// every visit. Gates SDK download + monitoring together, so unsampled visits pay nothing.
const MUX_SAMPLE = typeof window !== "undefined" && Math.random() < 0.15;

// Poster width: the card renders ≤345px (desktop) / 255px (mobile); 640 covers retina while
// being ~3x smaller than the backend's 1200px default (sized for full-screen iOS surfaces).
// Small enough that all 12 unique posters load near-instantly — eager, so none pop in mid-drift.
const POSTER_WIDTH = 640;
// Korean caption text is marked lang="ko" inside other-language pages (plan site-seo-geo 7.4 item 12).
const HANGUL = /[\uac00-\ud7a3]/;

// The caption fade, applied as a mask on the media itself (over the card's bg-black) instead of a
// black overlay on top. Same result — 80% dark at the bottom, clear by 62% up — but the dimming
// lives in the video's own layer, so the row WebKit leaks past the card's clip at the bottom edge
// is dimmed too (an overlay couldn't cover it: bright line; insetting the media: black line).
function media_fade(karaoke: boolean) {
  const mask = `linear-gradient(to top, rgba(0,0,0,0.2) 0%, rgba(0,0,0,${karaoke ? 0.3 : 0.4}) 31%, #000 62%)`;
  return { WebkitMaskImage: mask, maskImage: mask };
}

// Shrink the Mux poster to the card's size. The size rides on a ?width= query param, so swap
// it down (or append) \u2014 leaves non-Mux/S3 fallback URLs untouched.
function poster_url(url: string): string {
  return /[?&]width=\d+/.test(url)
    ? url.replace(/([?&]width=)\d+/, `$1${POSTER_WIDTH}`)
    : url;
}

type Props = {
  clip: MarketingClip;
  dataKey: string;
  isActive: boolean;
  /** Load the video only when the card is near the viewport — bounds simultaneous
   *  <video> elements so mobile (hard media-element limit) doesn't drop later cards. */
  shouldLoad: boolean;
  onSegmentEnd: () => void;
  /** Fires when the active video actually starts playing — lets the marquee defer
   *  neighbor prebuffering until the first clip is established (mobile cold-start). */
  onReady: () => void;
  /** Apple-Music karaoke captions + Speak-now pill + darker bg (the default). `?karaoke=0` → false. */
  karaoke?: boolean;
  /** Global volume toggle (marquee-owned). Default true (muted); only the active card emits audio. */
  muted?: boolean;
  /** Freeze playback while the in-app-browser blocker modal is open — keeps TikTok's webview from
   *  auto-fullscreening the inline video behind the modal. */
  frozen?: boolean;
  /** Restricted webview: don't render the <video> element at all. An empty media element is still
   *  tappable and summons the native (black) fullscreen player in webviews that don't allow inline
   *  playback — only the drifting poster is safe to show there. */
  posterOnly?: boolean;
};

function MarketingClipCard({ clip, dataKey, isActive, shouldLoad, onSegmentEnd, onReady, karaoke = true, muted = true, frozen = false, posterOnly = false }: Props) {
  const t = useTranslations("home");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [activeWordIdx, setActiveWordIdx] = useState(-1);
  const [ready, setReady] = useState(false); // first frame buffered → fade video over poster
  const [hasFrame, setHasFrame] = useState(false); // a decoded frame is on screen → poster can go
  const [mediaAspect, setMediaAspect] = useState(16 / 9); // w/h, for the crop_center object-position
  // Live playback position (absolute video time) driving the karaoke reveal. Separate from
  // activeWordIdx so the classic path's frozen captions stay unchanged.
  const [playhead, setPlayhead] = useState(clip.start_time);

  const onSegmentEndRef = useRef(onSegmentEnd);
  onSegmentEndRef.current = onSegmentEnd;
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const isActiveRef = useRef(isActive);
  isActiveRef.current = isActive;
  const mutedRef = useRef(muted); // read in play_from_start so a toggle doesn't restart playback
  mutedRef.current = muted;
  const frozenRef = useRef(frozen); // read in play_from_start / on_ready so a frozen card never plays
  frozenRef.current = frozen;

  const play_from_start = (video: HTMLVideoElement) => {
    if (frozenRef.current) return; // blocker modal is up — don't start (would fullscreen in TikTok)
    // iOS: React's `muted`/`playsInline` props don't reliably set the real state — force them
    // imperatively before play(). Defaults muted (autoplay allowed); the user's unmute tap is the
    // gesture that lets later clips start with sound.
    video.muted = mutedRef.current;
    video.playsInline = true;
    try { video.currentTime = clip.start_time; } catch { /* not seekable yet */ }
    video.defaultPlaybackRate = PLAYBACK_RATE;
    video.playbackRate = PLAYBACK_RATE;
    video.play().then(() => {
      video.playbackRate = PLAYBACK_RATE; // re-assert: starting playback can reset it to 1
      setReady(true);
      onReadyRef.current(); // active clip is established → marquee may now prebuffer neighbors
    }).catch((err: DOMException) => {
      // A MUTED inline autoplay denial is the restricted-webview signature (TikTok-style: inline
      // playback disallowed, so the clip sits on its first frame and a later gesture-adjacent
      // play() would open the native fullscreen player) — or an autoplay-off policy (Low Power
      // Mode, user setting), where posters are the right fallback anyway. Tell the marquee to
      // drop to poster-only BEFORE any tap can hand the webview a video to fullscreen. Unmuted
      // denials are ordinary audio policy — leave those alone.
      if (video.muted && video.currentSrc && err?.name === "NotAllowedError") {
        window.dispatchEvent(new CustomEvent("candid:autoplay-blocked"));
      }
    });
  };

  // Load (prebuffer) the video only while near the viewport; attach once, tear down when
  // it scrolls away. Keeps the live <video> count low enough for mobile media limits.
  useEffect(() => {
    if (!shouldLoad) return;
    const video = videoRef.current;
    if (!video) return;

    // Cap renditions (drops 1080p+) so the small marquee card loads fast on mobile — applies to
    // BOTH native iOS HLS and hls.js. Verified Mux accepts the param.
    const src = `https://stream.mux.com/${clip.mux_playback_id}.m3u8?max_resolution=720p`;
    const playerInitTime = Date.now(); // before load → accurate Mux "player startup time"
    const wantMux = !!MUX_DATA_ENV_KEY && MUX_SAMPLE;
    // caption_segment_id (not dataKey) so the marquee's two copies of a clip dedupe to one Mux video.
    const muxData = {
      env_key: MUX_DATA_ENV_KEY,
      player_name: "marketing-clip-marquee",
      player_init_time: playerInitTime,
      video_id: clip.caption_segment_id,
      video_title: clip.title,
      video_series: clip.tutor_name,
      video_stream_type: "on-demand",
    };
    let hls: import("hls.js").default | null = null;
    let cancelled = false;
    // ready fires on metadata, before any frame is decoded; hiding the poster then left the card
    // black until the first frame arrived. iOS native HLS may not decode until play(), hence "playing".
    const on_frame = () => { if (!cancelled) setHasFrame(true); };
    video.addEventListener("loadeddata", on_frame);
    video.addEventListener("playing", on_frame);
    const on_ready = () => {
      if (cancelled) return;
      try { video.currentTime = clip.start_time; } catch { /* ignore */ }
      setReady(true);
      if (isActiveRef.current) play_from_start(video); // already active when it finished loading
    };

    // Prefer hls.js (MSE); native HLS is the Safari/iOS-only fallback. mux-embed loads only when sampled.
    Promise.all([
      import("hls.js"),
      wantMux ? import("mux-embed") : Promise.resolve(null),
    ]).then(([{ default: Hls }, muxMod]) => {
      if (cancelled) return;
      const mux = muxMod?.default;
      if (Hls.isSupported()) {
        hls = new Hls({
          startPosition: clip.start_time,
          maxBufferLength: Math.ceil(clip.end_time - clip.start_time) + 4,
          startLevel: 0, // start at the lowest rendition → fast first frame, then ABR upgrades
          capLevelToPlayerSize: true, // never fetch a rendition bigger than the small card needs
        });
        hls.on(Hls.Events.MANIFEST_PARSED, on_ready);
        hls.loadSource(src);
        hls.attachMedia(video);
        mux?.monitor(video, { hlsjs: hls, Hls, data: muxData });
      } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = src;
        video.addEventListener("loadedmetadata", on_ready, { once: true });
        mux?.monitor(video, { data: muxData }); // Safari native HLS: no hls.js instance to pass
      }
    }).catch(() => {});

    return () => {
      cancelled = true;
      video.removeEventListener("loadeddata", on_frame);
      video.removeEventListener("playing", on_frame);
      (video as { mux?: { destroy(): void } }).mux?.destroy(); // before hls.destroy() — mux hooks hls events; no-op if unattached
      if (hls) hls.destroy();
      video.removeAttribute("src");
      setReady(false);
      setHasFrame(false);
      // Recycle like a LazyHStack: a card torn down off-screen resets its karaoke progress
      // so it returns as a fresh (dim) preview, not frozen-lit.
      setPlayhead(clip.start_time);
      setActiveWordIdx(-1);
    };
  }, [shouldLoad, clip]);

  // Play only while active; pause IN PLACE otherwise (freeze on the current/last frame —
  // no rewind, so a finished or interrupted clip rests where it stopped). Karaoke + end via rAF.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (!isActive || frozen) {
      video.pause(); // freeze on the current frame — do NOT rewind to start
      if (frozen) {
        // TikTok's webview may have already forced this video into native fullscreen; kick it back
        // out so it stops covering the blocker modal.
        const v = video as HTMLVideoElement & {
          webkitDisplayingFullscreen?: boolean;
          webkitExitFullscreen?: () => void;
        };
        if (v.webkitDisplayingFullscreen) v.webkitExitFullscreen?.();
      }
      return;
    }

    let raf = 0;
    let cancelled = false;
    play_from_start(video); // no-op until loaded; on_ready re-fires play once buffered

    const tick = () => {
      if (cancelled) return;
      if (video.playbackRate !== PLAYBACK_RATE) video.playbackRate = PLAYBACK_RATE; // hls/seek can reset it
      if (video.paused && video.readyState >= 2) {
        // Re-assert if play stalled/was blocked. NOTE: in a restricted webview this retry is the
        // fullscreen vector — the call landing inside a tap gesture inherits its activation and
        // "succeeds" straight into the native player. The muted-denial dispatch (see
        // play_from_start) flips the marquee to poster-only before that can happen.
        video.play().catch((err: DOMException) => {
          if (video.muted && video.currentSrc && err?.name === "NotAllowedError") {
            window.dispatchEvent(new CustomEvent("candid:autoplay-blocked"));
          }
        });
      }
      const t = video.currentTime;
      setPlayhead(t);
      const wlc = clip.word_level_captions;
      if (wlc) {
        // Keep each word highlighted until the NEXT word starts (or the clip ends) —
        // no blank gap between words. wlc is sorted by start_time.
        let idx = -1;
        for (let k = 0; k < wlc.length && t >= wlc[k].start_time; k++) idx = k;
        setActiveWordIdx(idx);
      }

      if (t >= clip.end_time) {
        cancelled = true;
        try { video.currentTime = clip.end_time; } catch { /* ignore */ } // rest on the last frame
        video.pause();
        onSegmentEndRef.current(); // play once, then the marquee hands off to the centered card
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      setActiveWordIdx(-1);
      video.pause();
    };
  }, [isActive, clip, frozen]);

  // On first load, show cards left of the viewport centre as already-played (captions fully lit)
  // so the row looks mid-stream, not all-dim. Runs once; play/recycle logic takes over after.
  useIsomorphicLayoutEffect(() => {
    const card = videoRef.current?.closest("[data-key]");
    if (!card) return;
    const rect = card.getBoundingClientRect();
    if (rect.right > 0 && rect.left + rect.width / 2 < window.innerWidth / 2) {
      setPlayhead(clip.end_time);
    }
  }, []);

  // Live volume: only the active card emits audio; everything else stays muted. Set the element
  // property directly — React's `muted` attribute doesn't reliably reflect to the DOM.
  useEffect(() => {
    const v = videoRef.current;
    if (v) v.muted = muted || !isActive;
  }, [muted, isActive]);

  // Marquee videos must NEVER stay fullscreen, wherever this card is embedded. Some webviews
  // (allowsInlineMediaPlayback = false) ignore playsInline and force-fullscreen a clip the moment
  // it plays. On begin: freeze every card via the marquee (src STAYS attached — unloading a video
  // mid-transition strands an empty black native player) and repeatedly kick the video back
  // inline (an exit call during the begin transition is ignored by WebKit, so retry until it
  // sticks). Only once the webview reports the fullscreen ended does the marquee drop to
  // poster-only and unload the videos for good.
  useEffect(() => {
    const video = videoRef.current as (HTMLVideoElement & {
      webkitDisplayingFullscreen?: boolean;
      webkitExitFullscreen?: () => void;
      webkitSetPresentationMode?: (mode: string) => void;
    }) | null;
    if (!video) return;
    // React's `playsInline` prop only emits `playsinline`; some webviews honor only `webkit-playsinline`.
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    let timer: ReturnType<typeof setTimeout> | undefined;
    const on_begin = () => {
      video.pause();
      window.dispatchEvent(new CustomEvent("candid:fullscreen-hijack"));
      let tries = 0;
      const kick = () => {
        if (video.webkitDisplayingFullscreen) {
          try { video.webkitSetPresentationMode?.("inline"); } catch { /* mode unsupported */ }
          video.webkitExitFullscreen?.();
        }
        if (++tries < 20) timer = setTimeout(kick, 120);
      };
      kick();
    };
    const on_end = () => {
      if (timer) clearTimeout(timer);
      window.dispatchEvent(new CustomEvent("candid:fullscreen-ended"));
    };
    video.addEventListener("webkitbeginfullscreen", on_begin);
    video.addEventListener("webkitendfullscreen", on_end);
    return () => {
      if (timer) clearTimeout(timer);
      video.removeEventListener("webkitbeginfullscreen", on_begin);
      video.removeEventListener("webkitendfullscreen", on_end);
    };
  }, [posterOnly]); // re-attach when the <video> mounts/unmounts with poster-only mode

  const words = clip.word_level_captions;

  // The admin-picked framing of a horizontal clip in the 3:4 card.
  const object_position = `${cover_position_x(clip.crop_center, mediaAspect, 3 / 4)} 50%`;

  return (
    <div
      data-key={dataKey}
      data-clip-id={clip.caption_segment_id}
      // isolate: own stacking context so the overlay layers always paint above the
      // <video> (mobile promotes playing video to its own layer otherwise).
      // overflow-hidden+rounded is the ONLY round-clip; media stays square (a rounded video layer paints a white corner AA).
      className="relative isolate h-[340px] md:h-[460px] aspect-[3/4] shrink-0 overflow-hidden rounded-[1.25rem] shadow-[0_4px_20px_rgba(0,0,0,0.22)] select-none bg-black"
      // WebKit clips a composited <video> to the border-box RECT and applies the radius as a
      // separate mask, so the two can disagree by a device pixel and leak a bright row of raw
      // video at the card's edge. A (fully opaque, so visually inert) mask forces one mask over
      // the whole subtree, which composited children can't escape.
      style={{ WebkitMaskImage: "-webkit-radial-gradient(white, black)" }}
    >
      {/* Poster stays mounted: instant paint + stable width before the video buffers. Eager +
          shrunk (POSTER_WIDTH): the 12 unique posters load up front so none pop in as the row
          drifts, yet they're small enough not to starve the cold first-clip load. Hidden once the
          video has a frame: both layers carry the see-through fade mask, so a visible poster would
          ghost through the playing video and halve the fade. */}
      {clip.thumbnail_url && (
        <img
          src={poster_url(clip.thumbnail_url)}
          alt=""
          draggable={false}
          decoding="async"
          onLoad={(e) => { const img = e.currentTarget; if (img.naturalHeight) setMediaAspect(img.naturalWidth / img.naturalHeight); }}
          className={`absolute inset-0 z-0 h-full w-full object-cover transition-opacity duration-300 ${hasFrame ? "opacity-0" : "opacity-100"}`}
          style={{ ...media_fade(karaoke), objectPosition: object_position }}
        />
      )}
      {/* pointer-events-none: the video is purely presentational (no controls; the marquee owns
          dragging) — a tap that reaches a media element makes restricted webviews open the native
          fullscreen player, even for an empty video. Not rendered at all in poster-only mode. */}
      {!posterOnly && (
        <video
          ref={videoRef}
          muted={muted || !isActive}
          playsInline
          preload="auto"
          onLoadedMetadata={(e) => { const v = e.currentTarget; if (v.videoHeight) setMediaAspect(v.videoWidth / v.videoHeight); }}
          style={{ ...media_fade(karaoke), objectPosition: object_position }}
          className={`pointer-events-none absolute inset-0 z-0 h-full w-full object-cover transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`}
        />
      )}

      {/* Top chrome — tutor avatar + name, one row. */}
      <div className="absolute inset-x-0 top-0 z-10 px-4 pt-3 pb-6 bg-gradient-to-b from-black/45 to-transparent">
        <div className="flex items-center gap-2">
          {clip.tutor_profile_picture_url ? (
            <img src={clip.tutor_profile_picture_url} alt="" draggable={false} decoding="async" className="shrink-0 h-[26.4px] w-[26.4px] md:h-[30.8px] md:w-[30.8px] rounded-full object-cover" />
          ) : (
            <span aria-hidden className="shrink-0 flex h-[26.4px] w-[26.4px] md:h-[30.8px] md:w-[30.8px] items-center justify-center rounded-full bg-white/25 text-white text-[13.2px] md:text-[15.4px] font-semibold">
              {clip.tutor_name.charAt(0)}
            </span>
          )}
          <span className="min-w-0 flex-1 truncate text-white text-[15.4px] md:text-[17.6px] font-semibold drop-shadow">{clip.tutor_name}</span>
        </div>
      </div>

      {/* Bottom — caption (word-level karaoke) + translation, over the media_fade mask above. */}
      {/* always-mounted + opacity so it fades OUT too; gated on isActive → one playing card at a time */}
      {/* Bottom-anchored: the pill + caption block grows upward, so short and long lines both sit
          on the darkest part of the fade instead of hanging from a fixed line mid-card. */}
      <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-5 md:pb-6">
      {karaoke && (
        <div className={`pointer-events-none mb-2 md:mb-3 flex justify-center transition-opacity duration-300 ease-out ${isActive && ready ? "opacity-100" : "opacity-0"}`}>
          {/* size tracks the card: smaller on the 340px mobile card, larger on the 460px desktop one */}
          <span className="inline-block rounded-md px-2 py-1 md:px-2.5 text-xs md:text-base font-semibold leading-tight text-black shadow" style={{ backgroundColor: KARAOKE_ACCENT }}>
            {t("speak_now")}
          </span>
        </div>
      )}
        <p className="text-white text-[1.62rem] md:text-[2.025rem] font-bold leading-tight" lang={HANGUL.test(clip.text) ? "ko" : undefined}>
          {karaoke ? (
            words && words.length > 0 ? (
              words.map((w, i) => {
                const next = words[i + 1];
                // extend a word's sweep into a tight (<0.2s) gap so it doesn't stall between words (iOS parity)
                const eff_end = next && next.start_time - w.end_time < 0.2 ? next.start_time : w.end_time;
                const fill = Math.min(1, Math.max(0, (playhead - w.start_time) / Math.max(0.0001, eff_end - w.start_time)));
                return (
                  <Fragment key={i}>
                    {/* dim base + full overlay revealed left→right; fill from live currentTime each frame
                        (not a CSS anim) so it can't drift from the video and freezes if it buffers */}
                    <span className="relative inline-block align-baseline">
                      <span style={{ color: KARAOKE_ACCENT, opacity: 0.6 }}>{w.text}</span>
                      {/* Drawn from an attribute so the page's text says each word once (crawlers). */}
                      <span aria-hidden data-text={w.text} className="absolute inset-0 before:content-[attr(data-text)]" style={{ color: KARAOKE_ACCENT, clipPath: `inset(0 ${(1 - fill) * 100}% 0 0)` }} />
                    </span>
                    {i < words.length - 1 ? " " : ""}{/* real space node so the line still wraps between words */}
                  </Fragment>
                );
              })
            ) : (
              <span style={{ color: KARAOKE_ACCENT }}>{clip.text}</span>
            )
          ) : words && words.length > 0 ? (
            words.map((w, i) => (
              <span key={i} style={i === activeWordIdx ? { color: KARAOKE_ACCENT } : undefined}>
                {w.text}{i < words.length - 1 ? " " : ""}
              </span>
            ))
          ) : (
            clip.text
          )}
        </p>
        {clip.translation && clip.translation !== clip.text && (
          <p className="mt-1.5 text-white/90 text-[0.945rem] md:text-[1.063rem] font-normal leading-snug drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">{clip.translation}</p>
        )}
      </div>
    </div>
  );
}

// memo: during a drag the marquee re-renders every frame as the centered card changes;
// without this all cards would re-render each frame and jank the detection/playback on mobile.
export default memo(MarketingClipCard);
