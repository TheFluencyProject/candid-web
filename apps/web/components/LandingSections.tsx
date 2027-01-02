import { getTranslations } from "next-intl/server";
import TutorRoster from "@/components/TutorRoster";
// import LessonLadder from "@/components/LessonLadder"; // lessons ladder hidden for now (below)
import LessonPath, { type PathLesson } from "@/components/LessonPath";
// import GardenGrow from "@/components/GardenGrow"; // garden section hidden for now (below)
import PageEnding from "@/components/PageEnding";
import ShadowDeck from "@/components/ShadowDeck";
import InputPhone, { type InputPhoneClip } from "@/components/InputPhone";
import { INPUT_CLIPS, DECK_SEED, text_in } from "@/lib/input-clips";
import ProgressPhone from "@/components/ProgressPhone";
import FocusModePhone from "@/components/FocusModePhone";
import HanjaPhone, { type HanjaSheetWord } from "@/components/HanjaPhone";
import { MONTH_TICKS, SAVED, WORD_COUNT } from "@/lib/progress-curve";
import { HANJA_WORDS } from "@/lib/hanja-words";
import ReviewCards from "@/components/ReviewCards";
import { type Tutor, type TutorCard, type MarketingClip, type LessonMeta, fetchTutor, fetchTutors, fetchMarketingClips, fetchLessonMeta } from "@/lib/api";
import { cover_position_x } from "@/lib/clip-crop";

// The home page's "about the app" sections, under its hero. Also rendered under the lesson share
// page's first screen (lesson-page-sections test), so it lives on its own rather than in SimpleLanding.

// object-position for a square cover-fit thumbnail: horizontal (16:9) ones centre on the saved focus x, vertical
// (9:16) ones on the tutor's framed focus y.
function square_thumb_position(l: LessonMeta): string {
  if (l.orientation === "horizontal") return `${cover_position_x(l.thumbnail_focus_x, 16 / 9, 1)} 50%`;
  const visible = 9 / 16, fy = l.thumbnail_focus_y;
  if (fy == null) return "50% 50%";
  return `50% ${Math.min(1, Math.max(0, (fy - visible / 2) / (1 - visible))) * 100}%`;
}

// The people row under the hero (and the lessons ladder's avatars) shows every public Korean tutor
// (Adam 11/24). These come first, in this order (Adam 11/24); everyone else follows, newest first.
// korean-jinnny is the real slug (three n's).
const PINNED_TUTOR_SLUGS = [
  "korean-mia",
  "korean-didi",
  "korean-hayden",
  "korean-grace",
  "korean-jinnny",
  "korean-hansoo",
  "korean-sol",
  "korean-ellie",
  "korean-tina",
];

// Pinned first (in pinned order), the rest keep the API's newest-first order.
function pinned_first(list: TutorCard[]): TutorCard[] {
  const rank = (slug: string) => {
    const i = PINNED_TUTOR_SLUGS.indexOf(slug);
    return i === -1 ? PINNED_TUTOR_SLUGS.length : i;
  };
  return [...list].sort((a, b) => rank(a.slug) - rank(b.slug));
}

// The list endpoint, or — if it fails (e.g. not deployed yet) — the pinned tutors one by one as before.
// Per-slug: a 404 drops out; a transient throw → Next serves the last cached render (see fetchTutor).
// Under a lesson or tutor page (share) a failed list only drops the creators row: it must not take the page down.
async function load_korean_tutors(locale: string, share: boolean): Promise<TutorCard[]> {
  try {
    return pinned_first(await fetchTutors("korean", locale));
  } catch {
    if (share) return [];
    return (await Promise.all(PINNED_TUTOR_SLUGS.map((slug) => fetchTutor(slug, locale)))).filter(
      (t): t is Tutor => t !== null
    );
  }
}

// The path section's two real lessons (Didi, Hayden: Adam's picks 11/17; Grace dropped 12/05, the section ran too tall), each in its own lesson accent
// with one of its own stickers beside its indent coin (public/landing/path-<id>-{locked,accent}.webp, w × h).
// `title_id`: a part of a split video shows its full lesson's title, not the part's (Adam 11/18).
// `title_en`: Adam's own wording + Title Case for the English page (11/18); other locales keep the fetched title.
const PATH_LESSONS: { lesson_id: string; title_id?: string; title_en?: string; accent: string; sticker: PathLesson["sticker"] }[] = [
  { lesson_id: "b66d4cb2-701f-43fb-b9b4-a10ec5ffa75e", title_id: "976b8bd3-087c-43bf-9e37-376f71dee399", title_en: "Korean Superstitions 🧿", accent: "#3ADAFF", sticker: { id: "didi-scary", w: 280, h: 205 } }, // Didi, 무서운 이야기 Part 7
  { lesson_id: "9a2983f0-f768-49d7-8bce-7a73b92bcecc", title_id: "87641d82-ac46-48e5-8de1-1ed0b3e6edac", title_en: "Tour My Home With Me 🏠", accent: "#C8C5F0", sticker: { id: "hayden-home1", w: 280, h: 218 } }, // Hayden, Tour my Home Part 1
];

// The shadowing section's clips (caption segment ids), picked by hand (Adam 12/05): a creator starring a clip
// no longer puts it on the home page (Dora's bed-making line did). These were the ones playing before 11/19.
const SHADOW_CLIP_IDS = [
  "834256e6-1c61-4f46-acf6-575fb1ca9e5c", // Mia: 오늘은 비가 많이 많이 왔어요.
  "4c0b53e7-fd5c-4675-ac66-17ed87d731f0", // Hayden: 이 공간은 거실이에요.
  "e33d5229-7671-4992-9e2f-f75a79181d30", // Hayden: 오늘은 한국이 이겼으면 좋겠다.
  "e4149ca4-2915-4b6d-91aa-27ac65c7d973", // Grace: 만들기도 엄청 쉬워요.
  "e03d9a05-0e5f-408d-a0f2-c7abb68a1397", // Grace: 밥 먹고 카페 갈래?
  "773fd649-216c-4fb9-ab10-bdae5f7b707b", // Grace: 메뉴도 엄청 다양하고 사람도 많고
  "ae43d8c6-1f1a-4bb7-8f77-8fb1ad12d9b4", // Hansoo: 여기 마이클 잭슨의 노래도 있네요.
];

// Fisher–Yates. Runs server-side (the route is dynamic — page.tsx reads
// headers()), so the order is fixed before hydration — no SSR/client mismatch.
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Spread each tutor's items evenly across the whole row: item i of a tutor with n items
// sits at (i + offset) / n, with a random per-tutor offset. Round-robin instead bunches a
// heavy tutor's extras at the tail (e.g. 6 Mia vs 1 Jinny → Mia, Mia, Mia in a row).
// Then, wherever two neighbors share a tutor, pull the next different tutor forward.
function spread<T>(lists: T[][]): T[] {
  const out = lists
    .flatMap((list, tutor) => {
      const offset = Math.random();
      return list.map((item, i) => ({ item, tutor, at: (i + offset) / list.length }));
    })
    .sort((a, b) => a.at - b.at);
  for (let i = 1; i < out.length; i++) {
    if (out[i].tutor !== out[i - 1].tutor) continue;
    const j = out.findIndex((x, k) => k > i && x.tutor !== out[i - 1].tutor);
    if (j !== -1) out.splice(i, 0, ...out.splice(j, 1));
  }
  return out.map((x) => x.item);
}

// Live starred clips, for home's hero phone and the shadowing section. A throw (backend hiccup, or the
// endpoint not deployed yet) returns [] — home's hero falls back to the static screenshot marquee.
export async function loadLandingClips(locale: string): Promise<MarketingClip[]> {
  try {
    // Home markets Korean — show only Korean creators' clips, not English tutors'.
    // Starred clips only: unstarred recency fill never reaches the landing page (none
    // starred → [] → the static screenshot marquee). Group by tutor and spread
    // each tutor evenly so names stay balanced along the row; shuffle for per-load variety.
    const by_tutor = new Map<string, MarketingClip[]>();
    for (const clip of await fetchMarketingClips(locale, { language: "korean" })) {
      const list = by_tutor.get(clip.tutor_name) ?? [];
      list.push(clip);
      by_tutor.set(clip.tutor_name, list);
    }
    return spread([...by_tutor.values()].map((l) => shuffle(l)));
  } catch {
    return [];
  }
}

// The comprehensible-input section's four lines, in the page's language (home's hero phone plays them too).
// Titles are fetched live (cached a week, like the path's); a failed fetch keeps the English title.
export async function loadInputClips(locale: string): Promise<InputPhoneClip[]> {
  return Promise.all(
    INPUT_CLIPS.map(async (c) => {
      const meta = await fetchLessonMeta(c.lesson_id, locale).catch(() => null);
      return {
        title: meta?.localized_title.replace(/\s*\n\s*/g, " ") || c.title,
        mux_playback_id: c.mux_playback_id,
        start: c.start,
        end: c.end,
        avatar: c.avatar,
        bars: c.bars,
        chips: c.chips,
        star: c.star,
        bubble: [c.bubble[0], text_in(c.bubble[1], locale)],
        peek: [c.peek[0], c.peek[1], text_in(c.peek[2], locale)],
        translation: text_in(c.translation, locale),
      };
    })
  );
}

// clips: pass the ones the page already loaded (home's hero shows them too), else they're loaded here.
// ctaHref: where the sections' download buttons go (default /download).
// ctaLabel: the buttons' label — tutor pages pass their own "TRY FOR FREE"; home + lesson pages say "GET STARTED" (cta_learn).
// share: under a lesson or tutor page (Adam 12/08) — the steps path goes after the phone sections; lesson pages' visitors
// already watch vlogs, so the listening + shadowing section titles pitch saving words and speaking instead of "in context"; the subtitles are Adam's own lines (12/08).
type Props = { locale: string; clips?: MarketingClip[]; ctaHref?: string; ctaLabel?: string; share?: "lesson" | "tutor" };

export default async function LandingSections({ locale, clips, ctaHref, ctaLabel: ctaLabelProp, share }: Props) {
  const t = await getTranslations("home");
  const ctaLabel = ctaLabelProp ?? t("cta_learn");
  // tracking-wide was tuned for the uppercase Latin labels; it just looks loose on Hangul.
  const tracking = locale === "ko" ? "" : "tracking-wide";
  const all_clips = clips ?? (await loadLandingClips(locale));

  const korean_tutors = await load_korean_tutors(locale, !!share);

  // Localized lesson titles; a failed fetch drops that lesson from the path, none left hides the section.
  const by_slug = new Map(korean_tutors.map((tu) => [tu.slug, tu]));
  const path_lessons = (
    await Promise.all(
      PATH_LESSONS.map(async ({ lesson_id, title_id, title_en, accent, sticker }): Promise<PathLesson | null> => {
        const [l, full] = await Promise.all([
          fetchLessonMeta(lesson_id, locale).catch(() => null),
          title_id ? fetchLessonMeta(title_id, locale).catch(() => null) : null,
        ]);
        if (!l) return null;
        const tutor = by_slug.get(l.tutor_slug);
        return { tutor_name: tutor?.name ?? l.tutor_name, avatar: tutor?.profile_picture_url ?? null, thumb: l.thumbnail_url ? { url: l.thumbnail_url, pos: square_thumb_position(l) } : null, title: (locale === "en" && title_en) || (full ?? l).localized_title.replace(/\s*\n\s*/g, " "), accent, sticker };
      })
    )
  ).filter((l): l is PathLesson => l !== null);

  // The shadowing section's cards: only the hand-picked SHADOW_CLIP_IDS among the starred clips, starting
  // halfway through so its phone never opens on the hero's clip. Only lines with word timings (karaoke + the
  // hidden word) that fit the card in two rows; a handful is plenty for the loop. Fewer than 2 hides the section.
  const SHADOW_MAX_CHARS = 15; // Korean characters, spaces not counted: 17 already wraps to 3 rows
  const shadow_clips = [...all_clips.slice(Math.floor(all_clips.length / 2)), ...all_clips.slice(0, Math.floor(all_clips.length / 2))]
    .filter((c) => SHADOW_CLIP_IDS.includes(c.caption_segment_id))
    .filter((c) => (c.word_level_captions?.length ?? 0) > 0 && c.text.replace(/\s/g, "").length <= SHADOW_MAX_CHARS)
    .slice(0, 5);

  const input_clips = await loadInputClips(locale);

  // The Progress phone's numbers, months and dates in the page's locale, formatted here so SSR and hydration agree.
  // progress_count is a template ("{n} words", "{n}개"): the number rolls up on its own between its two halves.
  const [count_before, count_after] = (t.raw("progress_count") as string).split("{n}");
  const utc = (iso: string) => new Date(`${iso}T12:00:00Z`);
  const month_fmt = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const day_fmt = new Intl.DateTimeFormat(locale, { month: "numeric", day: "numeric", timeZone: "UTC" });
  const hanja_words: HanjaSheetWord[] = HANJA_WORDS.map((w) => ({
    ko: w.ko,
    emoji: w.emoji,
    gloss: text_in(w.gloss, locale),
    img: w.img,
    pos: w.pos,
    roots: w.roots.map((r) => ({ syl: r.syl, meaning: text_in(r.meaning, locale), title: t("hanja_words_with", { syllable: r.syl }), words: r.words.map(([l, g]): [string, string] => [l, text_in(g, locale)]) })),
  }));

  const lesson_copy = share === "lesson";
  const path = path_lessons.length > 0 && <LessonPath title={t("path_title")} subtitle={t("path_subtitle")} ctaLabel={ctaLabel} ctaHref={ctaHref} tracking={tracking} lessons={path_lessons} />;

  return (
    <>
      {/* Section order (Adam 12/03): creators → steps → listening → speaking → students → garden → stickers.
          The listening (comprehensible input) section sits between the path and ShadowDeck. */}
      <TutorRoster title={t("roster_title")} subtitle={t("roster_subtitle")} tutors={korean_tutors} altSuffix={locale === "en" ? ", Korean tutor on Candid" : ""} />
      {/* Lessons ladder ("High-quality content for Korean learners") hidden for now (Adam 12/03): its heading never
          landed. To restore, uncomment this and its import (LessonLadder.tsx and its lessons_* copy are kept).
      <LessonLadder locale={locale} tutors={korean_tutors} ctaHref={ctaHref} /> */}
      {!share && path}
      <InputPhone ctaLabel={ctaLabel} ctaHref={ctaHref} tracking={tracking} tag={t(lesson_copy ? "input_tag_lesson" : "input_tag")} title={t(lesson_copy ? "input_title_lesson" : "input_title")} subtitle={t(lesson_copy ? "input_subtitle_lesson" : "input_subtitle")} seeMore={t("input_see_more")} clips={input_clips} seed={[DECK_SEED[0], text_in(DECK_SEED[1], locale)]} />
      <ShadowDeck ctaLabel={ctaLabel} ctaHref={ctaHref} tracking={tracking} tag={t("shadow_tag")} title={t(lesson_copy ? "shadow_title_lesson" : "shadow_title")} subtitle={t(lesson_copy ? "shadow_subtitle_lesson" : "shadow_subtitle")} clips={shadow_clips} />
      {/* Adam 12/04: after Shadowing, "progress, focus mode, hanja" (plan landing-progress-focus-hanja-sections-2026-12-04) */}
      <ProgressPhone
        ctaLabel={ctaLabel}
        ctaHref={ctaHref}
        tracking={tracking}
        tag={t("progress_tag")}
        title={t("progress_title")}
        subtitle={t("progress_subtitle")}
        screenTitle={t("progress_screen_title")}
        learning={t("progress_learning")}
        known={t("progress_known")}
        saved={t("progress_due_next")}
        count={[count_before ?? "", new Intl.NumberFormat(locale).format(WORD_COUNT), count_after ?? ""]}
        months={MONTH_TICKS.map(([, m]) => month_fmt.format(utc(`2026-${String(m).padStart(2, "0")}-15`)))}
        rows={SAVED.map((r) => ({ ko: r.ko, emoji: r.emoji, gloss: text_in(r.gloss, locale), date: day_fmt.format(utc(r.date)) }))}
      />
      <FocusModePhone ctaLabel={ctaLabel} ctaHref={ctaHref} tracking={tracking} tag={t("focus_tag")} title={t("focus_title")} subtitle={t("focus_subtitle")} />
      <HanjaPhone ctaLabel={ctaLabel} ctaHref={ctaHref} tracking={tracking} tag={t("hanja_tag")} title={t("hanja_title")} subtitle={t("hanja_subtitle")} words={hanja_words} />
      {share && path}
      <ReviewCards />
      {/* Garden section hidden for now (Adam 11/19): it's confusing, and 2 of 2 viewers so far stopped halfway
          through it and scrolled back up. To restore, uncomment this and its import (GardenGrow.tsx + its CSS are kept).
      <GardenGrow title={t("garden_title")} units={Array.from({ length: 30 }, (_, i) => t("garden_unit", { count: i + 1 }))} /> */}
      <PageEnding tracking={tracking} ctaHref={ctaHref} ctaLabel={ctaLabel} />
    </>
  );
}
