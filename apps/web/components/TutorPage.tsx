import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import MobileCTABar from "@/components/MobileCTABar";
import TutorNavbar from "@/components/TutorNavbar";
import StickyHeader from "@/components/StickyHeader";
import ScrollFadeIn from "@/components/ScrollFadeIn";
import BlurImage from "@/components/BlurImage";
import SiteFooter from "@/components/SiteFooter";
import JoinForFreePill from "@/components/JoinForFree/JoinForFreePill";
import JoinForFreeSheet from "@/components/JoinForFree/JoinForFreeSheet";
import MarketingClipMarquee from "@/components/MarketingClipMarquee";
import PhoneClipHero from "@/components/PhoneClipHero";
import DesktopCTA from "@/components/DesktopCTA";
import FlagExposure from "@/components/FlagExposure";
import HowItWorksSections from "@/components/HowItWorksSections";
import { lobster } from "@/lib/lobster";
import { localizeLanguageName, localizeMapCountry, capitalize, withKoreanParticle, formatHeroTitle } from "@/lib/i18n-helpers";
import { type Tutor, type TutorLanguageProficiency, type MarketingClip, fetchTutor, fetchMarketingClips } from "@/lib/api";
import { isJoinForFreeContext, isCandidtutorsHost } from "@/lib/canonical-hosts";
import { isLocale, routing, type Locale } from "@/i18n/routing";
import { previewArm, type SiteVisitor } from "@/lib/posthog-server";
import type { ShareImage } from "@/lib/seo-metadata";
import { alternatesFor, indexedLocalesFor } from "@/lib/seo-rules";
import { creatorData } from "@/lib/structured-data";
import JsonLd from "@/components/JsonLd";
import { TUTOR_SECTIONS_ARMS, TUTOR_SECTIONS_FLAG_KEY, TUTOR_TITLE_ARMS, TUTOR_TITLE_FLAG_KEY } from "@/lib/posthog-config";

function formatLanguages(languages: TutorLanguageProficiency[]): string {
  return languages
    .map((l) => {
      const name = capitalize(l.language);
      if (l.level === "native") return `${name} (native)`;
      return `${name} (${l.level})`;
    })
    .join(", ");
}

// Everything the page takes from the request comes in here, so app/[locale]/tutor/[slug] (per visitor) and
// app/stored-pages (one copy for crawlers) render the same page.
type Props = {
  locale: string;
  slug: string;
  host: string;
  // ?v=meta toggles the Meta-ad landing variant (different headline + CTA).
  query: { [key: string]: string | string[] | undefined };
  visitor: SiteVisitor;
};

// The page's own hero names: the search description is the line under its title (plan site-seo-geo 7.5).
function heroCopy(tutor: Tutor, locale: string) {
  const firstName = tutor.name.split(" ")[0];
  const localizedFirstName =
    locale === "ko" && tutor.metadata?.name_kr
      ? (tutor.metadata.name_kr as string)
      : firstName;
  const langLabel = localizeLanguageName(tutor.teaching_language, locale);
  const heroName = locale === "ko" ? withKoreanParticle(localizedFirstName) : localizedFirstName;
  return { localizedFirstName, langLabel, heroName };
}

// shareImage: only for the stored copy. Today's route gets its own from the opengraph-image.tsx beside it.
export async function tutorMetadata(raw: string, slug: string, shareImage?: ShareImage): Promise<Metadata> {
  const locale: Locale = isLocale(raw) ? raw : routing.defaultLocale;
  const tutor = await fetchTutor(slug, locale);

  if (!tutor) {
    return { title: "Guide Not Found — Candid" };
  }

  const t = await getTranslations({ locale, namespace: "tutor" });
  const { langLabel, heroName } = heroCopy(tutor, locale);
  const koreanName = (tutor.metadata?.name_kr as string) ?? tutor.name;
  // Link previews keep Adam's 12/02 line, "Study with <Name> on Candid", and the tutor's own tagline.
  const shareTitle = locale === "ko"
    ? `Candid에서 ${withKoreanParticle(koreanName)} 공부하기`
    : `Study with ${tutor.name} on Candid`;
  // Flatten the \n in cool_title for HTML meta description (single-line expected).
  const shareDescription = (tutor.cool_title ?? tutor.short_description ?? "").replace(/\n/g, " ");
  // Tab + search title: the same line plus the language (plan site-seo-geo Q1). Other languages use their
  // translated "Learn {language} with {name}" (they used to show the English title).
  const title = locale === "en"
    ? `Study ${langLabel} with ${tutor.name} on Candid`
    : locale === "ko"
      ? `Candid에서 ${withKoreanParticle(koreanName)} ${langLabel} 공부하기`
      : `${t("hero_title", { language: langLabel, name: tutor.name })} | Candid`;
  const description = t("hero_subtitle_alt", { language: langLabel, name: heroName });

  // English pages for every creator, Korean for the one who teaches English; never the language they teach
  // (plan site-seo-geo 7.3). Other languages still work for people, out of the index. The canonical is always
  // joincandid.co, so candidtutors.co and custom domains point at it.
  const indexed = indexedLocalesFor(tutor.teaching_language);
  const alternates = alternatesFor(locale, `/tutor/${slug}`, indexed);
  // The preview image is generated per tutor by app/[locale]/tutor/[slug]/opengraph-image.tsx.

  return {
    metadataBase: new URL("https://joincandid.co"),
    title,
    description,
    alternates,
    ...(indexed.includes(locale) ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      type: "website",
      url: alternates.canonical,
      title: shareTitle,
      description: shareDescription,
      siteName: "Candid",
      ...(shareImage ? { images: [shareImage] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description: shareDescription,
    },
  };
}

// App-screenshot sections are hidden for now — kept in code for a later day.
const SHOW_APP_SCREENSHOTS: boolean = false;

// Round-robin the language's clips across tutors so the row alternates one-by-one
// (mirrors SimpleLanding's interleave). The current tutor's group goes first.
function interleaveByTutor(clips: MarketingClip[], currentTutorName: string): MarketingClip[] {
  const groups = new Map<string, MarketingClip[]>();
  for (const c of clips) {
    const g = groups.get(c.tutor_name) ?? [];
    g.push(c);
    groups.set(c.tutor_name, g);
  }
  const ordered = [
    ...(groups.has(currentTutorName) ? [groups.get(currentTutorName)!] : []),
    ...[...groups.entries()].filter(([name]) => name !== currentTutorName).map(([, g]) => g),
  ];
  const out: MarketingClip[] = [];
  const max = Math.max(0, ...ordered.map((g) => g.length));
  for (let i = 0; i < max; i++) {
    for (const g of ordered) {
      if (i < g.length) out.push(g[i]);
    }
  }
  return out;
}

export default async function TutorPage({ locale, slug, host: host_header, query: sp, visitor }: Props) {
  setRequestLocale(locale);

  const [tutor, t, t_footer, clips] = await Promise.all([
    fetchTutor(slug, locale),
    getTranslations("tutor"),
    getTranslations("footer"),
    fetchMarketingClips(locale, { slug }).catch(() => [] as MarketingClip[]),
  ]);
  if (!tutor) {
    notFound();
  }

  // Three CTA modes by host:
  //  - candidtutors  → "Find your tutor" (App Store) + "Become a Candid Tutor" secondary
  //  - join_for_free → bottom-sheet web signup (per-tutor custom_domain only)
  //  - default       → existing "Get the app" / App Store badge (joincandid.co + previews)
  const candidtutors_brand = isCandidtutorsHost(host_header);
  const join_for_free = isJoinForFreeContext(host_header);
  const join_for_free_locale: Locale = isLocale(locale) ? locale : routing.defaultLocale;

  // Meta-ad landing variant: ?v=meta swaps hero copy + CTA, always-shows mobile sticky.
  const is_meta_variant = sp.v === "meta";
  // Karaoke captions are the default; ?karaoke=0 shows the old per-word-highlight style.
  const karaoke = sp.karaoke !== "0";

  // CTAs that open the Join-for-free sheet (instead of routing to the App Store):
  // custom_domain tutor pages AND every candidtutors.co tutor page (both default
  // and ?v=meta). joincandid.co/tutor stays on the App Store path.
  const uses_join_sheet = join_for_free || candidtutors_brand;

  // "Join {name}'s study club for conversational {lang}" framing — default on
  // candidtutors.co AND on the ?v=meta ad variant; original subtitle otherwise.
  const use_study_club_framing = is_meta_variant || candidtutors_brand;

  // Every tutor's CTA goes through /download/<slug>: the App Clip link carries no slug, so it
  // bypassed middleware and left those installs unattributable.
  const cta_href = `/download/${slug}`;

  // The hero CTA is always the pill now (desktop-cta-qr ended 11/18: the only QR test is desktop-qr-card, in the layout).
  // distinctId still seeds DesktopCTA's QR url.
  const { distinctId, stableArms } = visitor;

  const { localizedFirstName, langLabel, heroName } = heroCopy(tutor, locale);
  const site_locale: Locale = isLocale(locale) ? locale : routing.defaultLocale;
  // Creator photos say who they are (plan site-seo-geo 7.4 item 11); English pages spell it out.
  const photoAlt = locale === "en" ? `${tutor.name}, ${langLabel} tutor on Candid` : tutor.name;
  const channels = [
    tutor.instagram_handle && `https://www.instagram.com/${tutor.instagram_handle}`,
    tutor.tiktok_handle && `https://www.tiktok.com/@${tutor.tiktok_handle}`,
    tutor.youtube_handle && `https://www.youtube.com/@${tutor.youtube_handle.replace(/^@/, "")}`,
  ].filter((u): u is string => !!u);
  const structuredData = (
    <JsonLd
      data={creatorData(site_locale, {
        slug,
        name: tutor.name,
        description: t("hero_subtitle_alt", { language: langLabel, name: heroName }),
        image: tutor.large_profile_picture_url ?? tutor.profile_picture_url,
        sameAs: channels,
        languages: tutor.languages.map((l) => capitalize(l.language)),
        homeName: "Candid",
      })}
    />
  );
  // Web-only override; falls back to cool_title (and short_description for legacy API responses) when null.
  const coolTitle = formatHeroTitle(tutor.web_title_override ?? tutor.cool_title ?? tutor.short_description);
  // Speaking-screenshot hero copy: one tagline for every tutor; subtitle stays personalized.
  const heroTitle = t("hero_tagline_vertical"); // "Less scrolling.\nMore speaking." (two forced lines)
  const heroSubtitle = t("hero_subtitle_alt", { language: langLabel, name: heroName });
  // The hero phone: the app's shadowing screen drawn live from the tutor's starred clips, one after
  // another. No starred clips → their uploaded app screenshot; the photos are the last fallback.
  const heroClips = clips;
  const speakingShot = heroClips.length > 0
    ? null
    : (tutor.screenshot_shadow_url ?? tutor.screenshot_listen_url ?? tutor.web_bg_picture_url ?? tutor.large_profile_picture_url);

  // ─── simplified card layout (candidtutors.co + joincandid.co) ───────────
  // Single centered card on the dark page — no navbar, no app screenshots,
  // no App Store badge. candidtutors.co's CTA opens the web-signup sheet;
  // joincandid.co's CTA routes to the App Clip funnel. custom_domain pages
  // keep the full-bleed hero (see the main return below).
  if (candidtutors_brand) {
    const heroImage = tutor.web_bg_picture_url || tutor.large_profile_picture_url;
    return (
      <main
        data-tutor-slug={slug}
        className="min-h-screen flex flex-col"
        style={{ backgroundColor: "#18181C", color: "#FFFFFF" }}
      >
        {structuredData}
        <header className="px-6 md:px-10 pt-8">
          <a href="/" className="inline-block">
            <Image
              src="/wordmark-white.svg"
              alt="Candid"
              width={72}
              height={36}
              priority
              className="hover:opacity-80 transition-opacity"
            />
          </a>
        </header>
        <div className="flex-1 flex items-center justify-center px-4 py-8 lg:py-12">
          <div
            className="w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl"
            style={{ backgroundColor: "rgba(255,255,255,0.04)" }}
          >
            {heroImage ? (
              // Plain <img> direct from S3 — bypasses /_next/image transcode hop.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={heroImage}
                alt={photoAlt}
                className="w-full aspect-[16/9] object-cover"
              />
            ) : (
              <div
                className="w-full aspect-[16/9]"
                style={{ background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)" }}
              />
            )}
            <div className="p-6 md:p-8">
              <h1 className="text-2xl md:text-3xl font-semibold mb-2">{tutor.name}</h1>
              <p
                className="text-base md:text-lg font-light leading-snug mb-6"
                style={{ color: "rgba(255,255,255,0.75)" }}
                dangerouslySetInnerHTML={{ __html: coolTitle }}
              />
              {tutor.web_letter && (
                <p className="text-base leading-relaxed mb-8 whitespace-pre-line" style={{ color: "rgba(255,255,255,0.9)" }}>
                  {tutor.web_letter}
                </p>
              )}
              <JoinForFreePill
                label={t("study_with", { name: localizedFirstName })}
                variant="card"
              />
            </div>
          </div>
        </div>
        {/* Tutor's own clips — full-width row below the card (breaks out of max-w-2xl). */}
        {clips.length > 0 && (
          <div className="w-full">
            <MarketingClipMarquee clips={clips} karaoke={karaoke} muteToggle={false} />
          </div>
        )}
        <footer className="px-6 py-6 flex items-center justify-between flex-wrap gap-4 text-sm" style={{ color: "rgba(255,255,255,0.5)" }}>
          <p>&copy; {new Date().getFullYear()} The Fluency Project Inc.</p>
          <div className="flex gap-6">
            <Link href="/privacy" prefetch={false} className="hover:opacity-70 transition-opacity">
              {t_footer("privacy")}
            </Link>
            <Link href="/terms" prefetch={false} className="hover:opacity-70 transition-opacity">
              {t_footer("terms")}
            </Link>
          </div>
        </footer>
        <JoinForFreeSheet
          tutor_name={localizedFirstName}
          tutor_slug={slug}
          locale={join_for_free_locale}
        />
      </main>
    );
  }

  // tutor-page-sections (plan tutor-page-landing-sections-ab-2026-11-20) + tutor-page-hero-title (plan
  // tutor-page-hero-title-ab-2026-12-02): joincandid.co pages of Korean tutors only — the sections are all-Korean content
  // and home's title says Korean. Custom-domain pages (and candidtutors.co, above) stay out: no arm, no exposure.
  // The arms come from the layout's cached read; ?sections= / ?title= force one on local + previews.
  // A crawler gets control arms (from the same cached read) and no exposure.
  const tutorTestFlags = !join_for_free && tutor.teaching_language === "korean" ? visitor.flags : null;
  const sectionsArm = tutorTestFlags ? previewArm(sp.sections, TUTOR_SECTIONS_ARMS) ?? tutorTestFlags.tutorSections : undefined;
  const titleArm = tutorTestFlags ? previewArm(sp.title, TUTOR_TITLE_ARMS) ?? tutorTestFlags.tutorTitle : undefined;
  // real_life arm: home's hero title ("Learn real-life Korean"), wide layout only.
  const tHome = titleArm === "real_life" ? await getTranslations("home") : null;

  // joincandid.co / custom_domain full page. The clips row pulls from EVERY active tutor
  // teaching this language (not just this one) and alternates one-by-one, current first.
  // The sections arm replaces that row, so it skips the fetch.
  const languageClips = sectionsArm === "sections"
    ? []
    : await fetchMarketingClips(locale, { language: tutor.teaching_language }).catch(() => [] as MarketingClip[]);
  const creatorClips = interleaveByTutor(languageClips, tutor.name);
  // Only this tutor's clips in the row → "their daily dose"; multiple creators → discovery title.
  const singleCreator = new Set(creatorClips.map((c) => c.tutor_name)).size <= 1;

  return (
    <main
      data-tutor-slug={slug}
      className="min-h-screen"
      style={{ backgroundColor: "#18181C", color: "#FFFFFF" }}
    >
      {structuredData}
      {/* ─── Fixed Navbar ─── */}
      <TutorNavbar
        sentinelId="hero-sentinel"
        downloadUrl={`/download/${slug}`}
        alwaysWhite
        revealRightOnScroll={!uses_join_sheet}
        rightElement={
          join_for_free ? (
            <>
              <JoinForFreePill label={t("join_for_free")} variant="navbar-pill" />
              <JoinForFreePill label={t("join_for_free")} variant="mobile-navbar-pill" />
            </>
          ) : candidtutors_brand ? (
            // Top-right intentionally empty on tutor pages: desktop has the inline
            // hero badge, mobile has the bottom sticky CTA — top-right pill is redundant.
            <></>
          ) : (
            // joincandid: green "TRY FOR FREE" pill, revealed top-right on scroll (revealRightOnScroll).
            // Desktop only — mobile uses the bottom MobileCTABar.
            <a
              href={cta_href}
              rel="nofollow"
              data-tutor-name={localizedFirstName}
              className="hidden lg:inline-block px-5 py-2 rounded-full text-sm font-bold cta-3d"
              style={{ backgroundColor: "#89FFB4", color: "#000000" }}
            >
              {t("get_started")}
            </a>
          )
        }
      />

      {/* ─── Speaking-screenshot hero ─── */}
      <section className="relative px-6 md:px-12 pt-[84px] md:pt-[96px] pb-12 md:pb-16 lg:flex lg:items-center lg:min-h-screen lg:pt-0 lg:pb-0">
        <div className="mx-auto w-full max-w-6xl flex flex-col lg:flex-row lg:items-center lg:justify-center lg:gap-32">
          {/* Text column */}
          <div className="lg:max-w-xl">
            {tHome ? (
              // tutor-page-hero-title = real_life: below lg (phones, tablets) today's title; lg+ (the side-by-side hero)
              // home's "Learn real-life Korean", "real-life" in Lobster like SimpleLanding. Both are in the HTML, so
              // nothing flips on resize.
              <>
                <h1
                  className="hero-heading font-medium leading-[1.05] whitespace-pre-line text-[clamp(1.95rem,9vw,2.8rem)] lg:text-[3.15rem] mb-4 md:mb-5 animate-fade-in-up lg:hidden"
                  style={{ color: "#FFFFFF" }}
                >
                  {heroTitle}
                </h1>
                <h1
                  className="hidden lg:block hero-heading font-medium leading-[1.05] whitespace-pre-line [text-wrap:balance] text-[clamp(1.95rem,9vw,2.8rem)] lg:text-[3.15rem] mb-4 md:mb-5 animate-fade-in-up"
                  style={{ color: "#FFFFFF" }}
                >
                  {tHome.rich("hero_title", { cool: (chunks) => <span className={`pe-cool !font-normal ${lobster.className}`}>{chunks}</span> })}
                </h1>
              </>
            ) : (
              <h1
                className="hero-heading font-medium leading-[1.05] whitespace-pre-line text-[clamp(1.95rem,9vw,2.8rem)] lg:text-[3.15rem] mb-4 md:mb-5 animate-fade-in-up"
                style={{ color: "#FFFFFF" }}
              >
                {heroTitle}
              </h1>
            )}
            <p
              className="text-lg md:text-xl font-light leading-snug max-w-md animate-fade-in-up-delay-1"
              style={{ color: "rgba(255,255,255,0.8)" }}
            >
              {heroSubtitle}
            </p>
            {/* Desktop CTA — joincandid: scan-to-install QR; custom_domain: join pill.
                Mobile uses the bottom MobileCTABar either way. */}
            {uses_join_sheet ? (
              <div className="hidden lg:block mt-8 animate-fade-in-up-delay-2">
                <JoinForFreePill label={t("join_for_free")} variant="hero-pill" />
              </div>
            ) : (
              <div className="hidden lg:block mt-8 animate-fade-in-up-delay-2">
                <DesktopCTA
                  href={cta_href}
                  label={t("get_started")}
                  scanLabel={t("scan_to_get_started")}
                  inlineLabel={t("scan_to_study_free")}
                  tutorSlug={slug}
                  surface="tutor"
                  distinctId={distinctId}
                />
              </div>
            )}
          </div>

          {/* Speaking (shadowing) screenshot — no device frame, just the rounded screen */}
          {speakingShot && (
            <div className="flex justify-center mt-6 lg:mt-0 animate-fade-in-up-delay-1">
              {/* Plain <img> direct from S3 — bypasses the /_next/image transcode hop. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={speakingShot}
                alt={t("shadow", { firstName: localizedFirstName, language: langLabel })}
                className="block w-full max-w-[270px] lg:max-w-[400px] lg:max-h-[80vh] rounded-[2.5rem] shadow-2xl"
              />
            </div>
          )}
          {heroClips.length > 0 && (
            <div className="flex justify-center mt-6 lg:mt-0 animate-fade-in-up-delay-1">
              {/* Explicit lg width: unlike the <img>, this has no intrinsic size to hold the row open. */}
              <div className="w-full max-w-[270px] lg:max-w-none lg:w-[min(400px,calc(80vh*1000/2034))]">
                <PhoneClipHero clips={heroClips} alt={t("shadow", { firstName: localizedFirstName, language: langLabel })} />
              </div>
            </div>
          )}
          {/* No screenshot or clip yet → fall back to the round profile photo. */}
          {!speakingShot && heroClips.length === 0 && tutor.profile_picture_url && (
            <div className="order-first lg:order-none flex justify-center mb-8 lg:mb-0 animate-fade-in-up-delay-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={tutor.profile_picture_url}
                alt={photoAlt}
                className="block w-48 h-48 lg:w-80 lg:h-80 rounded-full object-cover shadow-2xl"
              />
            </div>
          )}
        </div>

        {/* Sentinel — drives the navbar CTA reveal on scroll. */}
        <div id="hero-sentinel" className="absolute inset-x-0 h-1" style={{ top: "70%" }} />
      </section>

      {/* ─── Centered profile photo + the tutor's written letter, signed off
             with their first name and (optional) handwritten signature image ─── */}
      {tutor.web_letter && (
        <section className="px-6 pt-14 md:pt-20 pb-10 md:pb-14">
          <div className="mx-auto max-w-xl">
            {(tutor.large_profile_picture_url || tutor.profile_picture_url) && (
              // Plain <img> direct from S3 — bypasses the /_next/image transcode hop.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={(tutor.large_profile_picture_url || tutor.profile_picture_url)!}
                alt={photoAlt}
                className="mx-auto block w-36 h-36 md:w-44 md:h-44 rounded-full object-cover shadow-2xl mb-8"
              />
            )}
            <p
              className="text-lg md:text-xl leading-relaxed whitespace-pre-line"
              style={{ color: "rgba(255,255,255,0.9)" }}
            >
              {tutor.web_letter}
            </p>
            <p className="mt-8 text-xl font-bold" style={{ color: "#FFFFFF" }}>
              {localizedFirstName}
            </p>
            {tutor.web_signature_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={tutor.web_signature_url}
                alt={`${tutor.name} signature`}
                className="mt-3 h-16 w-auto max-w-[240px] object-contain"
              />
            )}
          </div>
        </section>
      )}

      {/* ─── tutor-page-sections arm: the "How Candid works" divider + home sections in place of the creators row.
             Their buttons keep this tutor's /download link, so installs stay theirs. ─── */}
      {sectionsArm === "sections" && <HowItWorksSections locale={locale} ctaHref={cta_href} ctaLabel={t("get_started")} share="tutor" />}
      <FlagExposure flag={TUTOR_SECTIONS_FLAG_KEY} variant={stableArms ? undefined : sectionsArm} />
      {/* The title arm only shows at lg+, so only visitors that wide at load count. */}
      <FlagExposure flag={TUTOR_TITLE_FLAG_KEY} variant={stableArms ? undefined : titleArm} minWidth={1024} />

      {/* ─── "Learn with {name} & other creators" — clips from every tutor of this
             language, alternating one-by-one (current tutor first). Min 3 to show. ─── */}
      {creatorClips.length >= 3 && (
        <div className="w-full pt-16 md:pt-28 pb-16 md:pb-28">
          <div className="mx-auto max-w-6xl px-6 md:px-12 mb-4 md:mb-6">
            <h2
              className="hero-heading font-medium leading-[1.05] text-[clamp(1.95rem,9vw,2.8rem)] lg:text-[3.15rem]"
              style={{ color: "#FFFFFF" }}
            >
              {singleCreator
                ? t("daily_dose_with_tutor", { language: langLabel, name: heroName })
                : t("learn_with_creators", { name: localizedFirstName })}
            </h2>
            <p
              className="mt-3 text-lg md:text-xl font-light leading-snug max-w-2xl"
              style={{ color: "rgba(255,255,255,0.8)" }}
            >
              {t("creators_subtitle", { language: langLabel })}
            </p>
          </div>
          <MarketingClipMarquee clips={creatorClips} karaoke={karaoke} muteToggle={false} />
        </div>
      )}

      {/* ─── App Screenshots with Sticky Headers — hidden for now, kept for a later day ─── */}
      {SHOW_APP_SCREENSHOTS && (() => {
        const tVars = { firstName: localizedFirstName, language: langLabel };
        const country = localizeMapCountry(tutor.teaching_language, locale);
        const screenshots = [
          { url: tutor.screenshot_listen_url, title: t("listen", tVars) },
          { url: tutor.screenshot_week_url, title: t("week", tVars) },
          { url: tutor.screenshot_shadow_url, title: t("shadow", tVars) },
          { url: tutor.screenshot_map_url, title: t("map", { firstName: localizedFirstName, country }) },
          { url: tutor.screenshot_community_url, title: t("community") },
          { url: tutor.screenshot_intro_url, title: t("intro", tVars) },
        ].filter((s) => s.url);

        if (screenshots.length === 0) return null;

        return (
          <div className="pt-20 md:pt-28 lg:pt-32">
          {screenshots.map((s) => (
          <section key={s.url} className="relative">
            <StickyHeader>
              <ScrollFadeIn>
                <h2 className="text-center text-2xl md:text-3xl lg:text-4xl font-black uppercase tracking-tight">
                  {s.title}
                </h2>
              </ScrollFadeIn>
            </StickyHeader>
            {/* Screenshot — BlurImage anchors its fade/unblur to its own
                viewport rect so the animation feels right regardless of where
                the sibling sticky header is. */}
            <div className="flex justify-center px-6 pb-16 md:pb-24">
              <div className="w-full max-w-sm md:max-w-[500px] lg:max-w-[420px]">
                <BlurImage
                  src={s.url!}
                  alt={s.title}
                  className="w-full rounded-[2.5rem] shadow-2xl"
                />
              </div>
            </div>
          </section>
        ))}
          </div>
        );
      })()}


      {/* ─── Footer ─── */}
      {/* tutor variant on candidtutors.co + per-tutor custom_domain — drops
          App Store + Programs, swaps IG to @candidtutors. */}
      <SiteFooter variant={uses_join_sheet ? "tutor" : "joincandid"} />
      <MobileCTABar
        downloadUrl={cta_href}
        ctaLabel={
          use_study_club_framing
            ? t("study_with", { name: localizedFirstName })
            : join_for_free
              ? t("join_for_free")
              : t("get_started")
        }
        ctaSubtext={
          join_for_free ? t("join_for_free_subtext") : t("no_credit_card")
        }
        mode={uses_join_sheet ? "join" : "download"}
        alwaysVisible
      />
      {uses_join_sheet && (
        <JoinForFreeSheet
          tutor_name={localizedFirstName}
          tutor_slug={slug}
          locale={join_for_free_locale}
        />
      )}
    </main>
  );
}
