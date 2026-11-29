import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { GuideShell, doc_for, guide_base, h1, h2, inline, link_class, muted, p } from "./guide-ui";

type Props = {
  params: Promise<{ locale: string }>;
};

// The creator guide the tutor dashboard links to (was a Notion page until 2026-11-29): this index
// lists the sub-pages, like the Notion page did. Korean at /ko/creator-guide — the middleware sends
// Korean browsers there; every other locale shows English.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const doc = doc_for(locale);
  return { title: `Candid | ${doc.meta_title}`, description: doc.intro };
}

export default async function CreatorGuidePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const doc = doc_for(locale);
  const base = guide_base(locale);

  return (
    <GuideShell>
      <h1 className={h1}>{doc.title}</h1>
      <p className={p}>{inline(doc.intro, base)}</p>
      <p className={p} style={muted}>{doc.last_updated}</p>

      {doc.groups.map((g) => (
        <section key={g.title}>
          <h2 className={h2}>{g.title}</h2>
          {g.sections.map((s) => (
            <a key={s.id} href={`${base}/${s.id}`} className="flex gap-2 text-base leading-6 py-1.5 pl-1 hover:opacity-80">
              <span aria-hidden>{s.icon}</span>
              <span className={`font-medium ${link_class}`}>{s.title}</span>
            </a>
          ))}
        </section>
      ))}

      <p className={`${p} mt-10`}>{inline(doc.footer, base)}</p>
    </GuideShell>
  );
}
