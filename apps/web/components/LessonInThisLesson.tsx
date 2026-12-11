import Link from "next/link";

// The lesson page's "In this lesson" block (plan site-seo-geo §8 V3): the same real lesson text in every test arm,
// drawn by the server, so a visitor and a crawler without JavaScript read the lesson itself, not only its title.
// Every label is copy the site already has, except the heading (Adam's, plan §3 V3).
export interface LessonInThisLessonProps {
  heading: string;
  // "Upper Beginner Korean · 12 minutes"; null when neither is known.
  facts: string | null;
  // "Part 1 · Ordering at a café", only for a lesson with more than one part.
  parts: string[];
  vocabularyHeading: string;
  keyWords: { text: string; meaning: string }[];
  lines: { text: string; translation: string | null }[];
  creator: { href: string; label: string } | null;
  moreHeading: string;
  moreLessons: { href: string; title: string; tutorName: string; thumbnailUrl: string | null }[];
}

const MUTED = "rgba(255,255,255,0.6)";
const FAINT = "rgba(255,255,255,0.45)";
const RULE = "rgba(255,255,255,0.12)";

export default function LessonInThisLesson({
  heading,
  facts,
  parts,
  vocabularyHeading,
  keyWords,
  lines,
  creator,
  moreHeading,
  moreLessons,
}: LessonInThisLessonProps) {
  return (
    <section aria-labelledby="in-this-lesson" className="px-5 pt-14 pb-10 lg:pt-20" style={{ borderTop: `1px solid ${RULE}` }}>
      <div className="max-w-3xl mx-auto">
        <h2 id="in-this-lesson" className="text-2xl md:text-3xl font-semibold">
          {heading}
        </h2>
        {facts && (
          <p className="mt-2 text-base" style={{ color: MUTED }}>
            {facts}
          </p>
        )}

        {parts.length > 1 && (
          <ol className="mt-6 space-y-1.5 text-base">
            {parts.map((part) => (
              <li key={part}>{part}</li>
            ))}
          </ol>
        )}

        {keyWords.length > 0 && (
          <>
            <h3 className="mt-10 text-sm font-medium uppercase tracking-wide" style={{ color: FAINT }}>
              {vocabularyHeading}
            </h3>
            <dl className="mt-4 grid grid-cols-2 gap-x-6 sm:gap-x-10 gap-y-4">
              {keyWords.map((word) => (
                <div key={word.text}>
                  <dt className="text-lg font-medium">{word.text}</dt>
                  <dd className="mt-0.5 text-base" style={{ color: MUTED }}>
                    {word.meaning}
                  </dd>
                </div>
              ))}
            </dl>
          </>
        )}

        {lines.length > 0 && (
          // The video's opening lines, as a transcript excerpt.
          <div className="mt-10 pl-4 space-y-4" style={{ borderLeft: `2px solid ${RULE}` }}>
            {lines.map((line, i) => (
              <p key={i} className="text-base leading-relaxed">
                {line.text}
                {line.translation && (
                  <span className="block text-sm" style={{ color: MUTED }}>
                    {line.translation}
                  </span>
                )}
              </p>
            ))}
          </div>
        )}

        {creator && (
          <p className="mt-10 text-base">
            <Link href={creator.href} className="underline underline-offset-4 hover:opacity-70 transition-opacity">
              {creator.label}
            </Link>
          </p>
        )}

        {moreLessons.length > 0 && (
          <>
            <h3 className="mt-10 text-sm font-medium uppercase tracking-wide" style={{ color: FAINT }}>
              {moreHeading}
            </h3>
            <ul className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-5">
              {moreLessons.map((lesson) => (
                <li key={lesson.href}>
                  <Link href={lesson.href} className="block hover:opacity-80 transition-opacity">
                    {lesson.thumbnailUrl && (
                      // Plain <img> direct from S3, like the hero's — no /_next/image hop.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={lesson.thumbnailUrl}
                        alt=""
                        loading="lazy"
                        className="w-full aspect-video object-cover rounded-xl"
                      />
                    )}
                    <span className="mt-2 block text-base font-medium leading-snug">{lesson.title}</span>
                    <span className="mt-0.5 block text-sm" style={{ color: FAINT }}>
                      {lesson.tutorName}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
