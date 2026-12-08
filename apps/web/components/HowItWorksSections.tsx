import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import LandingSections from "@/components/LandingSections";

// The "How Candid works" divider + the home page's sections, under a share page's first screen.
// Rendered by the lesson page (lesson-page-sections) and tutor pages (tutor-page-sections) in their sections arm.
// ctaHref: where the sections' download buttons go (the page's own /download/<slug> link).
// ctaLabel: tutor pages pass their "TRY FOR FREE"; lesson pages keep the home sections' "GET STARTED".
export default async function HowItWorksSections({ locale, ctaHref, ctaLabel, share }: { locale: string; ctaHref: string; ctaLabel?: string; share: "lesson" | "tutor" }) {
  const tHome = await getTranslations("home");
  return (
    // Options 6 + 9 combined (Adam 11/17): the caps label in an outlined pill sitting on a gray hairline; below the
    // line the page starts a lighter gray and fades back to the page color over the first section (about a screen).
    <div
      id="how-it-works"
      className="mt-16 border-t border-[#4B4B50]"
      style={{ background: "linear-gradient(#202026, #18181C 100svh) no-repeat, #18181C" }}
    >
      <div className="-mt-[17px] flex justify-center px-6 pb-10">
        <h2
          className={`rounded-full border border-[#4B4B50] px-4 py-2 text-[12px] leading-4 font-bold uppercase whitespace-nowrap ${locale === "ko" ? "" : "tracking-[0.14em]"}`}
          style={{ backgroundColor: "#202026" }}
        >
          {tHome("how_it_works")}
        </h2>
      </div>
      <NextIntlClientProvider>
        <LandingSections locale={locale} ctaHref={ctaHref} ctaLabel={ctaLabel} share={share} />
      </NextIntlClientProvider>
    </div>
  );
}
