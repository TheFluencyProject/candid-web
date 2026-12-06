import { getTranslations } from "next-intl/server";
import ReviewSlider from "@/components/ReviewSlider";

// Real learner reviews (App Store + in-app support chat), same card as the iOS paywall's
// Reviews stage (PaywallReviewCards.swift). Quotes live in messages under home.reviews.<id>,
// translated per locale; <b>…</b> is the bold part. Names are first names only, never localized.
// ORDER = SHOW ORDER, strongest sell first. The slider starts at the top of this list.
const REVIEWS = [
  { id: "madina_new", name: "Madina" }, // my favorite way to learn Korean — always first
  { id: "luke", name: "Luke" }, // best Korean app, better than Duolingo + Memrise
  { id: "mank", name: "m-ank" }, // App Store 12/06: deleted two other language apps for this one
  { id: "moi", name: "Moi" }, // stands out vs bunpo + TTMIK
  { id: "camille", name: "Camille" }, // Korean Mode lock = accountability
  { id: "madina", name: "Madina" }, // natural and enjoyable
  { id: "trinity", name: "Trinity" }, // love the app, relatable videos
] as const;

function Stars() {
  return (
    <div className="flex gap-0.5 text-[#89FFB4]" aria-label="5 stars">
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 20 20" className="h-4 w-4 md:h-[18px] md:w-[18px] fill-current" aria-hidden>
          <path d="M10 1.5l2.6 5.3 5.9.9-4.25 4.1 1 5.85L10 14.9l-5.25 2.75 1-5.85L1.5 7.7l5.9-.9z" />
        </svg>
      ))}
    </div>
  );
}

async function reviewCards() {
  const t = await getTranslations("home");
  // Cards, quote text, stars and padding ~20% bigger than before (Adam 12/05: "the student feedback could be a little bit bigger … the text").
  // Solid gray, not white/60: an alpha color fades emoji too. #A7A7A9 is what white/60
  // rendered as on this card (white/5 over #18181C), so the text itself looks the same.
  return REVIEWS.map((r) => (
    <figure
      key={r.id}
      className="flex h-full flex-col rounded-[18px] md:rounded-[22px] border border-white/[0.08] bg-white/[0.05] p-[20px] md:p-[24px]"
    >
      <Stars />
      <blockquote className="mt-2 md:mt-3 text-[18px] md:text-[21px] leading-snug text-[#A7A7A9]">
        {t.rich(`reviews.${r.id}`, {
          b: (chunks) => <strong className="font-medium text-white">{chunks}</strong>,
        })}
      </blockquote>
      <figcaption className="mt-auto pt-2 md:pt-3 text-right text-[18px] md:text-[21px] leading-snug text-[#A7A7A9]">{r.name}</figcaption>
    </figure>
  ));
}

export default async function ReviewCards() {
  const t = await getTranslations("home");
  return (
    // Content height, not a full screen: next to the creators row, two short centered screens left ~500px
    // of empty page between them (Adam 11/17). Then: at least 75% of a screen, centered (Adam 11/17: "more of it,
    // like 75%"). [&>*]:w-full: a flex column shrinks the slider's auto-margined box to its content otherwise.
    <section className="flex min-h-[75svh] flex-col justify-center py-20 [&>*]:w-full">
      {/* same heading size as the other sections (Adam 11/17: "clearly isn't tall enough") */}
      <h2 className="px-6 text-[30px] font-medium leading-[1.08] tracking-[-0.03em] text-center [text-wrap:balance] mb-8 min-[860px]:text-[clamp(36px,4vw,54px)] min-[860px]:mb-12">
        {t("reviews_title")}
      </h2>
      <ReviewSlider cards={await reviewCards()} />
    </section>
  );
}
