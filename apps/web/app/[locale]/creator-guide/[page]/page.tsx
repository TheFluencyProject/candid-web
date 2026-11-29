import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Blocks, GuideShell, doc_for, guide_base, h1, link_class, muted } from "../guide-ui";

type Props = {
  params: Promise<{ locale: string; page: string }>;
};

// One sub-page of the creator guide (one Notion sub-page), e.g. /creator-guide/inviting.
function find(locale: string, page: string) {
  const doc = doc_for(locale);
  const section = doc.groups.flatMap((g) => g.sections).find((s) => s.id === page);
  return section ? { doc, section } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, page } = await params;
  const found = find(locale, page);
  if (!found) return {};
  return { title: `Candid | ${found.section.title}` };
}

export default async function CreatorGuideSubPage({ params }: Props) {
  const { locale, page } = await params;
  setRequestLocale(locale);
  const found = find(locale, page);
  if (!found) notFound();
  const { doc, section } = found;
  const base = guide_base(locale);

  return (
    <GuideShell>
      <a href={base} className="inline-block text-sm leading-5 pb-6 hover:opacity-80" style={muted}>
        ← <span className={link_class}>{doc.meta_title}</span>
      </a>
      <h1 className={h1}>{section.icon} {section.title}</h1>
      <Blocks blocks={section.blocks} base={base} />
    </GuideShell>
  );
}
