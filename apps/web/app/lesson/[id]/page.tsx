import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";

import DownloadQRInterceptor from "@/components/DownloadQRInterceptor";
import DesktopCTA from "@/components/DesktopCTA";
import FlagExposure from "@/components/FlagExposure";
import HowItWorksSections from "@/components/HowItWorksSections";
import LessonPagePath, { type LessonPathCopy } from "@/components/LessonPagePath";
import LessonThumb from "@/components/LessonThumb";
import ScrollNav from "@/components/ScrollNav";
import JsonLd from "@/components/JsonLd";
import LessonInThisLesson, { type LessonInThisLessonProps } from "@/components/LessonInThisLesson";
import {
  fetchLessonMeta,
  fetchLessonPath,
  fetchLessonPreview,
  fetchTutor,
  type LessonMeta,
  type LessonPathData,
  type LessonPreviewData,
} from "@/lib/api";
import { alignLessonPath } from "@/lib/lesson-path-align";
import { localizeLanguageName } from "@/lib/i18n-helpers";
import { getDistinctId, getLessonPageFlags, isStableArmRequest, previewArm } from "@/lib/posthog-server";
import { lessonLocale } from "@/lib/seo-metadata";
import { alternatesFor, indexedLocalesFor, localizedPath } from "@/lib/seo-rules";
import { lessonData } from "@/lib/structured-data";
import { LESSON_HERO_ARMS, LESSON_HERO_FLAG_KEY, QR_CARD_ARMS, LESSON_SECTIONS_ARMS, LESSON_SECTIONS_FLAG_KEY } from "@/lib/posthog-config";
import type { Locale } from "@/i18n/routing";

const SHARE_DESCRIPTIONS: Record<Locale, string> = {
  en: "Candid is your guide to real, spoken language through a tutor's real life in the country.",
  ko: "Candid는 나만의 튜터가 보여주는 실생활 영어 프로그램입니다.",
  ja: "Candidは、現地で暮らすチューターのリアルな日常を通して、生きた話し言葉を学べるガイドです。",
  zh: "Candid 带你通过当地导师的真实生活，学习真实的口语。",
  "zh-Hant": "Candid 帶你透過當地導師的真實生活，學習道地的口說。",
  es: "Candid es tu guía al idioma real y hablado a través de la vida real de un tutor en su país.",
  ru: "Candid — ваш проводник в живой разговорный язык через реальную жизнь преподавателя в его стране.",
  fr: "Candid est ton guide vers la vraie langue parlée, à travers la vie réelle d’un tuteur dans son pays.",
  vi: "Candid giúp bạn học ngôn ngữ nói thực tế qua cuộc sống thật của gia sư tại đất nước của họ.",
  th: "Candid คือไกด์ที่พาคุณเรียนภาษาพูดจริงผ่านชีวิตจริงของติวเตอร์ในประเทศของเขา",
  id: "Candid adalah panduanmu menuju bahasa lisan yang nyata lewat kehidupan nyata seorang tutor di negaranya.",
  de: "Candid ist dein Weg zur echten, gesprochenen Sprache – durch das echte Leben eines Tutors in seinem Land.",
  it: "Candid è la tua guida alla lingua parlata vera, attraverso la vita reale di un tutor nel suo paese.",
};

// This route lives OUTSIDE the [locale] group (excluded from the next-intl matcher),
// so there's no translation context here — keep the little UI copy in a local map.
// scanLabel/inlineLabel are the desktop-cta-qr morph/inline arms' copy; that test is en only, so other locales fall back to en.
// inThisLesson: the "In this lesson" block's heading (plan site-seo-geo §3 V3, Adam's words; the rest translate it).
const COPY: Record<Locale, { cta: (name: string) => string; qrTitle: string; scanLabel?: string; inlineLabel?: string; privacy: string; terms: string; inThisLesson: string }> = {
  en: { cta: (name) => `Study with ${name}`, qrTitle: "Download Candid to get started", scanLabel: "SCAN TO GET STARTED", inlineLabel: "Scan to get started", privacy: "Privacy", terms: "Terms", inThisLesson: "In this lesson" },
  ko: { cta: (name) => `${name}와 공부하기`, qrTitle: "Candid 다운로드하고 시작하기", privacy: "개인정보", terms: "이용약관", inThisLesson: "레슨 내용" },
  ja: { cta: (name) => `${name}と勉強する`, qrTitle: "Candidをダウンロードしてはじめよう", privacy: "プライバシー", terms: "利用規約", inThisLesson: "このレッスンの内容" },
  zh: { cta: (name) => `和${name}一起学习`, qrTitle: "下载 Candid，马上开始", privacy: "隐私", terms: "条款", inThisLesson: "本课内容" },
  "zh-Hant": { cta: (name) => `和${name}一起學習`, qrTitle: "下載 Candid，馬上開始", privacy: "隱私權", terms: "條款", inThisLesson: "本課內容" },
  es: { cta: (name) => `Estudia con ${name}`, qrTitle: "Descarga Candid para empezar", privacy: "Privacidad", terms: "Términos", inThisLesson: "En esta lección" },
  ru: { cta: (name) => `Учиться с ${name}`, qrTitle: "Скачай Candid, чтобы начать", privacy: "Конфиденциальность", terms: "Условия", inThisLesson: "В этом уроке" },
  fr: { cta: (name) => `Étudie avec ${name}`, qrTitle: "Télécharge Candid pour commencer", privacy: "Confidentialité", terms: "Conditions", inThisLesson: "Dans cette leçon" },
  vi: { cta: (name) => `Học cùng ${name}`, qrTitle: "Tải Candid để bắt đầu", privacy: "Quyền riêng tư", terms: "Điều khoản", inThisLesson: "Trong bài học này" },
  th: { cta: (name) => `เรียนกับ ${name}`, qrTitle: "ดาวน์โหลด Candid เพื่อเริ่มต้น", privacy: "ความเป็นส่วนตัว", terms: "ข้อกำหนด", inThisLesson: "ในบทเรียนนี้" },
  id: { cta: (name) => `Belajar bareng ${name}`, qrTitle: "Unduh Candid untuk mulai", privacy: "Privasi", terms: "Ketentuan", inThisLesson: "Di pelajaran ini" },
  de: { cta: (name) => `Lerne mit ${name}`, qrTitle: "Lade Candid, um loszulegen", privacy: "Datenschutz", terms: "Bedingungen", inThisLesson: "In dieser Lektion" },
  it: { cta: (name) => `Studia con ${name}`, qrTitle: "Scarica Candid per iniziare", privacy: "Privacy", terms: "Termini", inThisLesson: "In questa lezione" },
};

// Band labels match the app's Answers.xcstrings wording, in every site locale.
const BAND_LABELS: Record<Locale, Record<string, string>> = {
  en: { beginner: "Beginner", upper_beginner: "Upper Beginner", lower_intermediate: "Lower Intermediate", intermediate: "Intermediate" },
  ko: { beginner: "초급", upper_beginner: "초중급", lower_intermediate: "중하급", intermediate: "중급" },
  ja: { beginner: "初級", upper_beginner: "初級の上", lower_intermediate: "中級の下", intermediate: "中級" },
  zh: { beginner: "初级", upper_beginner: "初级偏上", lower_intermediate: "中级偏下", intermediate: "中级" },
  "zh-Hant": { beginner: "初級", upper_beginner: "初級偏上", lower_intermediate: "中級偏下", intermediate: "中級" },
  es: { beginner: "Principiante", upper_beginner: "Principiante alto", lower_intermediate: "Intermedio bajo", intermediate: "Intermedio" },
  ru: { beginner: "Начальный", upper_beginner: "Продвинутый начинающий", lower_intermediate: "Ниже среднего", intermediate: "Средний" },
  fr: { beginner: "Débutant", upper_beginner: "Débutant avancé", lower_intermediate: "Intermédiaire inférieur", intermediate: "Intermédiaire" },
  vi: { beginner: "Sơ cấp", upper_beginner: "Sơ cấp cao", lower_intermediate: "Trung cấp thấp", intermediate: "Trung cấp" },
  th: { beginner: "ระดับต้น", upper_beginner: "ระดับต้นสูง", lower_intermediate: "ระดับกลางต้น", intermediate: "ระดับกลาง" },
  id: { beginner: "Pemula", upper_beginner: "Pemula atas", lower_intermediate: "Menengah bawah", intermediate: "Menengah" },
  de: { beginner: "Anfänger", upper_beginner: "Fortgeschrittener Anfänger", lower_intermediate: "Untere Mittelstufe", intermediate: "Mittelstufe" },
  it: { beginner: "Principiante", upper_beginner: "Principiante avanzato", lower_intermediate: "Intermedio basso", intermediate: "Intermedio" },
};

// The path arm's left column (LessonPagePath lines the path up with its top) and its Study button (the phone card
// shows once it scrolls away).
const HERO_ID = "lesson-hero";
const HERO_CTA_ID = "lesson-hero-cta";

function buildTitle(lesson: LessonMeta | null): string {
  const title = lesson?.localized_title;
  if (!title) return "Candid";
  if (lesson.tutor_name) return `${lesson.tutor_name} on Candid: ${title}`;
  return `Candid: ${title}`;
}

// Search description from facts + existing labels (plan site-seo-geo 7.5): "{Level} · Watch · Shadowing (12
// expressions) · Vocab Practice (8 words) · Listening Quiz. Daily listening & speaking practice for real-life,
// conversational {language}". Korean pages (Naver's 80-character limit) get the one line only.
async function searchDescription(lesson: LessonMeta, path: LessonPathData | null, locale: Locale): Promise<string> {
  const t = await getTranslations({ locale, namespace: "lesson_path" });
  const tTutor = await getTranslations({ locale, namespace: "tutor" });
  const line = tTutor("hero_subtitle", { language: localizeLanguageName(lesson.teaching_language, locale) });
  if (locale === "ko") return line;
  const nodes = path?.units.flatMap((u) => u.nodes) ?? [];
  const sum = (kind: string) => nodes.filter((n) => n.kind === kind).reduce((total, n) => total + (n.goal ?? 0), 0);
  const expressions = lesson.shadowing_expression_count ?? sum("speak");
  const words = lesson.vocab_word_count ?? sum("vocab");
  const quiz = nodes.some((n) => n.kind === "quiz");
  const band = lesson.difficulty_band ? BAND_LABELS[locale][lesson.difficulty_band] : null;
  const parts = [
    band,
    t("watch"),
    expressions ? `${t("shadowing")} (${t("expressions", { count: expressions })})` : null,
    words ? `${t("vocab_practice")} (${t("words", { count: words })})` : null,
    quiz ? t("listening_quiz") : null,
  ].filter(Boolean);
  return `${parts.join(" · ")}. ${line}`;
}

// Indexed when the backend says the lesson is (plan site-seo-geo 7.2; until that field reaches prod, every lesson
// stays as indexable as it is today) and this language is switched on for it (7.3).
function indexedLocales(lesson: LessonMeta): Locale[] {
  return lesson.indexable === false ? [] : indexedLocalesFor(lesson.teaching_language);
}

// The "In this lesson" block (plan site-seo-geo §8 V3): the backend's key words, lines and more lessons, plus the
// lesson's level, length and parts. Every label but the heading is copy the site already has.
async function inThisLessonProps(
  lesson: LessonMeta,
  path: LessonPathData | null,
  preview: LessonPreviewData,
  locale: Locale,
): Promise<LessonInThisLessonProps> {
  const [tPath, tTutor, tHome] = await Promise.all([
    getTranslations({ locale, namespace: "lesson_path" }),
    getTranslations({ locale, namespace: "tutor" }),
    getTranslations({ locale, namespace: "home" }),
  ]);
  const language = localizeLanguageName(lesson.teaching_language, locale);
  // "Upper Beginner Korean", or the language alone without a level.
  const levelOf = (band: string | null | undefined) => {
    const label = band ? BAND_LABELS[locale][band] : null;
    return label ? `${label} ${language}` : language;
  };
  const seconds = lesson.duration_seconds ?? path?.units.reduce((total, unit) => total + unit.watch_seconds, 0) ?? 0;
  // The runtime's own words for "12 minutes" in each language.
  const length = seconds > 0
    ? new Intl.NumberFormat(locale, { style: "unit", unit: "minute", unitDisplay: "long" }).format(Math.max(1, Math.round(seconds / 60)))
    : null;
  return {
    heading: COPY[locale].inThisLesson,
    facts: [levelOf(lesson.difficulty_band), length].filter(Boolean).join(" · "),
    parts: (path?.units ?? []).map((unit, i) => [tPath("part", { count: i + 1 }), unit.title].filter(Boolean).join(" · ")),
    vocabularyHeading: tHome("input_tag_lesson"),
    keyWords: preview.key_words,
    lines: preview.lines,
    creator: lesson.tutor_slug && lesson.tutor_name
      ? { href: localizedPath(locale, `/tutor/${lesson.tutor_slug}`), label: tTutor("hero_title", { language, name: lesson.tutor_name }) }
      : null,
    moreHeading: levelOf(preview.more_lessons_band),
    moreLessons: preview.more_lessons.map((more) => ({
      href: localizedPath(locale, `/lesson/${more.id}`),
      title: more.title,
      tutorName: more.tutor_name,
      thumbnailUrl: more.thumbnail_url,
    })),
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const locale = await lessonLocale();
  const lesson = await fetchLessonMeta(id, locale);

  const title = buildTitle(lesson);
  // Link previews keep the one share line per language.
  const shareDescription = SHARE_DESCRIPTIONS[locale];
  if (!lesson) return { title, description: shareDescription };

  const path = await fetchLessonPath(lesson.lesson_id, locale);
  const indexed = indexedLocales(lesson);
  const alternates = alternatesFor(locale, `/lesson/${id}`, indexed);

  return {
    metadataBase: new URL("https://joincandid.co"),
    title,
    description: await searchDescription(lesson, path, locale),
    alternates,
    ...(indexed.includes(locale) ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      type: "website",
      url: alternates.canonical,
      title,
      description: shareDescription,
      siteName: "Candid",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: shareDescription,
    },
  };
}

export default async function LessonPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;
  // English at /lesson/{id}, another language at /{locale}/lesson/{id} (the middleware rewrites it here).
  const locale = await lessonLocale();
  // This route is outside [locale], so next-intl has no request locale: set it, or the home sections
  // below (getTranslations("home")) would all render in English.
  setRequestLocale(locale);

  const lesson = await fetchLessonMeta(id, locale);
  if (!lesson) notFound();

  const [tutor, path, preview] = await Promise.all([
    // Tutor branding is best-effort: a hiccup fetching the tutor must not crash the
    // lesson page, so fall back to no-branding (null) rather than letting fetchTutor throw.
    lesson.tutor_slug ? fetchTutor(lesson.tutor_slug, locale).catch(() => null) : null,
    // Fetched in both hero arms (never throws; null = no path), so the hero test only counts lessons that have one.
    fetchLessonPath(lesson.lesson_id, locale),
    // "In this lesson", every arm and every crawler (never throws; null = indexable lessons only, or the route isn't
    // live yet → no block).
    fetchLessonPreview(lesson.lesson_id, locale),
  ]);

  const copy = COPY[locale];
  const inThisLesson = preview ? await inThisLessonProps(lesson, path, preview, locale) : null;
  // No desktop-cta-qr here any more (Adam 11/18: only the QR test below): the Study button is always the pill.
  const distinctId = await getDistinctId();
  const query = await searchParams;
  // lesson-page-sections + lesson-page-hero arms (every locale): the same cached evaluation AnonAnalytics bootstraps.
  const lessonFlags = await getLessonPageFlags(distinctId);
  // A crawler (no cookie, no language header) got control arms above and is never counted.
  const stableArms = await isStableArmRequest();
  const sectionsVariant = previewArm(query.sections, LESSON_SECTIONS_ARMS) ?? lessonFlags.sections;
  const heroVariant = previewArm(query.hero, LESSON_HERO_ARMS) ?? lessonFlags.hero;
  // Path arm only when there's a path (fetch failed / route not live yet / no units → today's hero, and no
  // hero exposure below, so the test only counts visitors who saw their arm).
  const pathArm = heroVariant === "path" ? path : null;
  // desktop-qr-card, path arm only (Adam 11/18): the desktop QR after a Study press — today's centred popup or the corner
  // card. Its exposure is the interceptor's, when a QR first shows. Today's hero keeps the popup, outside the test.
  const qrVariant = pathArm ? previewArm(query.qr, QR_CARD_ARMS) ?? lessonFlags.qr : undefined;
  // The lesson's accent drives the path and its Study buttons (black text, like home's lit coins); the site's mint without one.
  const accent = lesson.accent_color || "#89FFB4";
  const pathCopy = pathArm ? ((await getMessages()).lesson_path as LessonPathCopy) : null;
  const downloadHref = `/download/${lesson.tutor_slug}?l=${lesson.lesson_id}`;
  const ctaLabel = copy.cta(lesson.tutor_name || "Candid");
  // Every arm (Adam 11/30): the home screen's pinned top bar — wordmark + its "Get started" pill, here to this
  // lesson's download link; the pill shows once the hero's own button has gone under the bar, at every width
  // (desktop too, Adam 12/01: otherwise the two buttons compete).
  const nav = (
    <ScrollNav
      ctaLabel={(await getTranslations("home"))("cta_learn")}
      tracking={locale === "ko" ? "" : "tracking-wide"}
      href={downloadHref}
      heroCtaId={HERO_CTA_ID}
      heroGateAll
    />
  );
  // Tutor row ("Grace · Lower Intermediate"), every width.
  const bandLabel = lesson.difficulty_band ? BAND_LABELS[locale][lesson.difficulty_band] ?? null : null;
  const tutorPhoto = tutor?.large_profile_picture_url ?? tutor?.profile_picture_url ?? null;

  // Level subtitle ("Upper Beginner Korean") hidden for now — see the JSX below.
  // const languageLabel = localizeLanguageName(lesson.teaching_language, locale);
  // const bandLabel = lesson.difficulty_band ? BAND_LABELS[locale][lesson.difficulty_band] : null;
  // const levelSubtitle = bandLabel ? `${bandLabel} ${languageLabel}` : languageLabel;

  const tutorRow = (className: string) => (
    <div className={`${className} inline-flex items-center gap-3`}>
      {tutorPhoto && (
        // Plain <img> direct from S3 — bypasses the /_next/image transcode hop.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={tutorPhoto} alt={lesson.tutor_name} className="w-7 h-7 rounded-full object-cover" />
      )}
      <span className="text-base font-medium lg:font-normal">
        {lesson.tutor_name}
        {bandLabel && ` · ${bandLabel}`}
      </span>
    </div>
  );

  // /download/{slug} = this tutor's App Store link. On desktop the interceptor below
  // swallows the click and pops a QR of the equivalent /qr/{slug} link (same
  // destination, but scannable without tripping the App Clip card); mobile navigates
  // normally. Either way the click is tracked as study_cta_clicked.
  const studyCta = (
    <DesktopCTA
      href={downloadHref}
      label={ctaLabel}
      scanLabel={copy.scanLabel ?? COPY.en.scanLabel!}
      inlineLabel={copy.inlineLabel ?? COPY.en.inlineLabel!}
      tutorSlug={lesson.tutor_slug}
      lessonId={lesson.lesson_id}
      surface="lesson"
      distinctId={distinctId}
      color={pathArm ? accent : undefined}
    />
  );

  return (
    <main data-tutor-slug={lesson.tutor_slug} className="flex flex-col" style={{ backgroundColor: "#18181C", color: "#FFFFFF" }}>
      <JsonLd
        data={lessonData(locale, {
          id,
          title: lesson.localized_title,
          creatorName: lesson.tutor_name,
          creatorSlug: lesson.tutor_slug,
          homeName: "Candid",
        })}
      />
      {pathArm && pathCopy ? (
        // lesson-page-hero = path: the pinned top bar; desktop = thumbnail, title, tutor row and button pinned in a
        // centered left column beside the lesson's whole path; phones = the same first screen, the path below it.
        <>
          {nav}
          <div className="pt-[61px] px-4 lg:px-10 lg:grid lg:grid-cols-[minmax(360px,440px)_minmax(480px,600px)] lg:justify-center lg:gap-[72px]">
            <aside>
              {/* lg+: vertically centred under the bar; LessonPagePath starts its first part on this column's top line. */}
              <div id={HERO_ID} className="flex flex-col items-center text-center pt-3 pb-2 lg:sticky lg:top-[61px] lg:min-h-[calc(100svh-61px)] lg:justify-center lg:pt-4 lg:pb-12">
                {/* lg+: the title, tutor row and button sit under the frame, so they come off its height too. */}
                <LessonThumb lesson={lesson} lgMaxPx={360} lgReservedPx={360} animate={false} />
                <h1 className="mt-5 lg:mt-6 text-2xl md:text-3xl font-semibold max-w-xl lg:max-w-md leading-snug">
                  {lesson.localized_title}
                </h1>
                {tutorRow("mt-3")}
                <div id={HERO_CTA_ID} className="mt-5 lg:mt-7">
                  {studyCta}
                </div>
              </div>
            </aside>
            <LessonPagePath
              path={pathArm}
              accent={accent}
              copy={pathCopy}
              ctaLabel={ctaLabel}
              ctaHref={downloadHref}
              heroId={HERO_ID}
              heroCtaId={HERO_CTA_ID}
              lesson={{
                title: lesson.localized_title,
                tutor: lesson.tutor_name,
                thumbUrl: lesson.thumbnail_url || null,
                // The tutor's framing (vertical sources only), like the hero's crop.
                thumbPos: lesson.orientation !== "horizontal" && typeof lesson.thumbnail_focus_y === "number"
                  ? `50% ${Math.round(Math.min(Math.max(lesson.thumbnail_focus_y, 0), 1) * 100)}%`
                  : "50% 50%",
              }}
            />
            {/* Runs as the HTML parses (after the CSS, before first paint): starts the path on the left column's top line. */}
            <script dangerouslySetInnerHTML={{ __html: `(${alignLessonPath.toString()})(${JSON.stringify(HERO_ID)})` }} />
          </div>
        </>
      ) : (
        // One viewport tall, so the CTA is always reachable without scrolling and the footer
        // still starts below the fold. svh, not vh — vh on mobile Safari is the URL-bar-hidden
        // viewport, which is what pushed the CTA off screen.
        <div className="min-h-[100svh] flex flex-col pt-[61px]">
          {nav}

          <section className="flex-1 flex flex-col lg:flex-row items-center justify-center lg:gap-14 px-5 py-4 text-center">
            {/* lg+: title/tutor/CTA sit beside the frame, so only the header and padding come off the height. */}
            <LessonThumb lesson={lesson} lgMaxPx={440} lgReservedPx={160} />

            {/* lg+: beside the frame, left-aligned. */}
            <div className="flex flex-col items-center lg:items-start lg:text-left">
            <h1 className="mt-5 lg:mt-3 text-2xl md:text-3xl font-semibold max-w-xl lg:max-w-md leading-snug">
              {lesson.localized_title}
            </h1>
            {/* Hidden for now. Title → tutor row falls back to mt-6, the same layout this had
                whenever the old category subtitle was null. */}
            {/* <p className="mt-2 text-base md:text-lg font-light" style={{ color: "rgba(255,255,255,0.6)" }}>
              {levelSubtitle}
            </p> */}

            {/* lg+: above the title. */}
            {tutorRow("mt-4 lg:mt-0 lg:order-first")}

            <div id={HERO_CTA_ID} className="mt-5 lg:mt-10">{studyCta}</div>
            </div>
          </section>
        </div>
      )}
      {/* The card's title + line take the path's Study colour: the lesson's accent. */}
      <DownloadQRInterceptor label={copy.qrTitle} qrArm={stableArms ? undefined : qrVariant} cardColor={accent} />

      {/* lesson-page-sections test arm: the home page's sections under the first screen, so the heading
          only shows once the visitor scrolls. Their buttons keep this lesson's download link. */}
      {sectionsVariant === "sections" && <HowItWorksSections locale={locale} ctaHref={downloadHref} share="lesson" />}
      <FlagExposure flag={LESSON_SECTIONS_FLAG_KEY} variant={stableArms ? undefined : sectionsVariant} />
      <FlagExposure flag={LESSON_HERO_FLAG_KEY} variant={path && !stableArms ? heroVariant : undefined} />

      {/* "In this lesson": the same in every arm, under the first screen (and under the sections arm's sections). */}
      {inThisLesson && <LessonInThisLesson {...inThisLesson} />}

      {/* Path arm, phones: room for the floating Study card under the last line. */}
      <footer
        className={`px-5 pt-6 flex items-center justify-between flex-wrap gap-4 text-sm ${pathArm ? "pb-[170px] lg:pb-6" : "pb-6"}`}
        style={{ color: "rgba(255,255,255,0.5)" }}
      >
        <p>&copy; {new Date().getFullYear()} The Fluency Project Inc.</p>
        <div className="flex gap-6">
          <Link href="/privacy" className="hover:opacity-70 transition-opacity">
            {copy.privacy}
          </Link>
          <Link href="/terms" className="hover:opacity-70 transition-opacity">
            {copy.terms}
          </Link>
        </div>
      </footer>
    </main>
  );
}
