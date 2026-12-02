import { getTranslations } from "next-intl/server";
import { type LessonMeta, type TutorCard, fetchLessonMeta } from "@/lib/api";
import { cover_position_x } from "@/lib/clip-crop";
import DownloadCta from "@/components/DownloadCta";

// "Korean lessons for every level" (mockup C2, Adam 11/11–11/17): real lessons Beginner →
// Advanced, read left to right down two staggered columns, with the heading beside them. Levels are fixed
// here, not read from the lesson (Adam picked the cards and their levels 12/02).
type Level = "beginner" | "upper_beginner" | "lower_intermediate" | "intermediate" | "upper_intermediate" | "advanced";
// `thumb` swaps in a site-only image for a lesson whose own thumbnail doesn't suit the card (same focus math applies).
// `title` swaps in a site-only English title (other locales keep the lesson's own).
// `focus_y` overrides a vertical thumbnail's saved focus (0 = top edge, 1 = bottom).
// `tutor_slug` shows another tutor's name and photo on the card.
const LADDER: { lesson_id: string; level: Level; thumb?: string; title?: string; focus_y?: number; tutor_slug?: string }[] = [
  // Hayden, Let's Take a Walk. Its thumbnail is the clip's first frame, with "Slow Korean Vlog" over it; this is
  // a clean frame ~2 s in, Hayden facing the camera (Adam 11/17).
  { lesson_id: "97c601b9-8aef-4bac-9660-255e4be267c2", level: "beginner", thumb: "/landing/ladder-hayden-walk.webp" },
  // Mia and a friend in her bedroom, a scene rather than a portrait (Adam 12/02). The lesson is difficulty_level
  // lower_intermediate; shown as Upper Beginner here.
  // Top-aligned so her friend's face isn't cut off.
  { lesson_id: "2e967257-d3b2-44b6-b9f9-1eee9321e0c8", level: "upper_beginner", focus_y: 0 }, // Mia, We Love Animals
  // Middle left: the one card that isn't a portrait breaks up the faces. Mia's lesson, shown under Hansoo so the
  // ladder doesn't carry two Mia cards (Adam 12/02).
  { lesson_id: "44a2d5ab-2a1e-4632-9422-200540b4dd89", level: "lower_intermediate", tutor_slug: "korean-hansoo" }, // Rainy Day in Hanok
  // Taehyun's newest, middle right (Adam 12/02). Its own title is "Using Please to Order Politely"; filmed in London.
  { lesson_id: "c7c229a3-b130-4dec-a727-1b47940e5382", level: "intermediate", title: "A Day in London with Me 🇬🇧" }, // Taehyun
  // Grace's best thumbnail, bottom left (Adam 12/02). The lesson is difficulty_level lower_intermediate.
  { lesson_id: "24af495d-1dca-4922-b7a2-36e3cdd7515b", level: "upper_intermediate" }, // Grace, Catching Up With A Friend
  // The whole lesson, not one of its split parts ("How You're Listening Tonight" was a part) (Adam 12/02).
  { lesson_id: "203548ad-21af-4724-a70c-11b7d114f201", level: "advanced" }, // Didi, Late Night Talk And Advice
];

// Site-only level colors (Adam 11/17). The card's bottom panel and its top-left tag share it.
const LEVEL_COLOR: Record<Level, string> = {
  beginner: "#89FFB4",
  upper_beginner: "#7AE6E5",
  lower_intermediate: "#A4D8FE",
  intermediate: "#C9B8FF",
  upper_intermediate: "#EDB8F2",
  advanced: "#FFBFB8",
};

// The thumbnail's box is the 2:3 card minus its panel: about 0.9 wide-to-tall.
const BOX_ASPECT = 0.9;

// object-position for a cover-fit thumbnail: horizontal (16:9) ones centre on the saved focus x, vertical
// (9:16) ones on the tutor's framed focus y.
function thumb_position(l: LessonMeta): string {
  if (l.orientation === "horizontal") return `${cover_position_x(l.thumbnail_focus_x, 16 / 9, BOX_ASPECT)} 50%`;
  const visible = Math.min(9 / 16 / BOX_ASPECT, 1);
  const fy = l.thumbnail_focus_y;
  if (fy == null || visible >= 1) return "50% 50%";
  return `50% ${Math.min(1, Math.max(0, (fy - visible / 2) / (1 - visible))) * 100}%`;
}

type Card = { lesson: LessonMeta; level: Level };

function LessonCard({ lesson, level, tutor, label }: Card & { tutor: TutorCard | undefined; label: string }) {
  const avatar = tutor?.profile_picture_url;
  return (
    <div
      className="relative flex aspect-[2/3] flex-col overflow-hidden rounded-[20px] min-[600px]:rounded-[22px] border border-white/[0.08] bg-[#111]"
      style={{ ["--lv" as string]: LEVEL_COLOR[level] }}
    >
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {/* Real thumbnails only, never a random frame. */}
        <img src={lesson.thumbnail_url} alt="" loading="lazy" className="h-full w-full object-cover" style={{ objectPosition: thumb_position(lesson) }} />
        {/* Shaped like the app's CardSticker; always the panel's color. */}
        <span className="absolute left-2 top-2 min-[860px]:left-2.5 min-[860px]:top-2.5 z-[2] flex h-6 min-[860px]:h-7 items-center whitespace-nowrap rounded-[7px] bg-[var(--lv)] px-2 min-[860px]:px-2.5 text-[11px] min-[860px]:text-[13px] font-semibold text-[#141414] shadow-[0_2px_8px_rgba(0,0,0,.25)]">
          {label}
        </span>
      </div>
      <div className="relative z-[1] bg-[var(--lv)] px-[11px] pb-3 pt-2.5 min-[860px]:px-4 min-[860px]:pb-4 min-[860px]:pt-3.5 text-[#141414]">
        <div className="text-sm min-[860px]:text-[17px] font-semibold leading-[1.25] tracking-[-0.01em]">
          {lesson.localized_title.replace(/\s*\n\s*/g, " ")}
        </div>
        {/* The tutor's name is a solid gray, never faded; the photo is full strength (Adam 11/17). */}
        <div className="mt-1.5 min-[860px]:mt-2 flex items-center gap-[7px] text-xs min-[860px]:text-sm font-medium text-[#4B4B50]">
          {avatar && <img src={avatar} alt="" className="h-4 w-4 min-[860px]:h-5 min-[860px]:w-5 rounded-full object-cover" />}
          {tutor?.name ?? lesson.tutor_name}
        </div>
      </div>
    </div>
  );
}

export default async function LessonLadder({ locale, tutors, ctaHref }: { locale: string; tutors: TutorCard[]; ctaHref?: string }) {
  const t = await getTranslations("home");
  // A failed fetch drops that card (a hiccup here shouldn't take the home page down with it).
  const cards = (
    await Promise.all(
      LADDER.map(async ({ lesson_id, level, thumb, title, focus_y, tutor_slug }) => {
        const lesson = await fetchLessonMeta(lesson_id, locale).catch(() => null);
        if (!lesson) return null;
        return {
          lesson: {
            ...lesson,
            ...(thumb && { thumbnail_url: thumb }),
            ...(focus_y != null && { thumbnail_focus_y: focus_y }),
            ...(tutor_slug && { tutor_slug, tutor_name: "" }),
            ...(title && locale === "en" && { localized_title: title }),
          },
          level,
        };
      })
    )
  ).filter((c): c is Card => c !== null);
  // Fewer than 4 can't show "every level": hide the section.
  if (cards.length < 4) return null;

  const by_slug = new Map(tutors.map((tu) => [tu.slug, tu]));
  const card = (c: Card) => (
    <LessonCard key={c.lesson.lesson_id} {...c} tutor={by_slug.get(c.lesson.tutor_slug)} label={t(`levels.${c.level}`)} />
  );
  // Read left to right: even indexes down the first column, odd down the second.
  const columns = [cards.filter((_, i) => i % 2 === 0), cards.filter((_, i) => i % 2 === 1)];

  return (
    // At least one screen under the top bar (Adam 11/17); this one can run taller.
    <section className="flex min-h-[calc(100svh-61px)] flex-col justify-center py-16">
      {/* Cards always get the bigger share (3:2), so the heading side never feels wider (Adam 11/17).
          overflow-clip, not hidden, on ancestors: hidden would break the sticky heading. */}
      <div className="mx-auto grid w-full max-w-[1040px] grid-cols-1 items-start gap-8 px-4 min-[860px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] min-[860px]:gap-[clamp(32px,5vw,72px)] min-[860px]:px-8">
        {/* One gap both ways (24px, 12px on phones); the second column sits a bit lower: 35% of a
            column's width, about a quarter card, not a half-card checkerboard (Adam 11/17). */}
        <div className="mx-auto grid w-full max-w-[480px] grid-cols-2 gap-3 min-[860px]:max-w-none min-[860px]:gap-6">
          {columns.map((col, i) => (
            <div key={i} className={`flex flex-col gap-3 min-[860px]:gap-6 ${i === 1 ? "mt-[35%]" : ""}`}>
              {col.map(card)}
            </div>
          ))}
        </div>
        {/* Phones: heading first, centered. Desktop: on the right, left-aligned, level with the first card's
            top, then held at the top bar + 24px + 14vh while the cards scroll (Adam 11/17). */}
        <div className="order-first text-center [word-break:keep-all] min-[860px]:order-none min-[860px]:sticky min-[860px]:top-[calc(61px+24px+14vh)] min-[860px]:text-left">
          <h2 className="text-[30px] font-medium leading-[1.08] tracking-[-0.03em] [text-wrap:balance] min-[860px]:text-[clamp(36px,4vw,54px)]">
            {t("lessons_title")}
          </h2>
          <p className="mt-4 text-base leading-normal text-gray-300 [text-wrap:pretty] min-[860px]:text-[19px]">{t("lessons_subtitle")}</p>
          <DownloadCta label={t("cta_learn")} tracking={locale === "ko" ? "" : "tracking-wide"} className="mt-6" color={LEVEL_COLOR.lower_intermediate} href={ctaHref} />
        </div>
      </div>
    </section>
  );
}
