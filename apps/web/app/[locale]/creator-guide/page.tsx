import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { CREATOR_GUIDE, type GuideBlock, type GuideDoc, type GuideImage } from "@/lib/creator-guide-copy";

type Props = {
  params: Promise<{ locale: string }>;
};

// The creator guide the tutor dashboard links to (was a Notion page until 2026-11-29). Korean at
// /ko/creator-guide; every other locale shows English. Styled like the creator invite page.
function doc_for(locale: string): GuideDoc {
  return locale === "ko" ? CREATOR_GUIDE.ko : CREATOR_GUIDE.en;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const doc = doc_for(locale);
  return { title: `Candid | ${doc.meta_title}`, description: doc.intro };
}

// Notion-style link: same color as the text, faint underline.
const link_class = "underline decoration-[rgba(240,239,237,0.35)] underline-offset-[3px] hover:decoration-[rgba(240,239,237,0.8)]";

// Notion's own font stack.
const NOTION_FONT = 'ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI Variable Display", "Segoe UI", Helvetica, "Apple Color Emoji", Arial, sans-serif, "Segoe UI Emoji", "Segoe UI Symbol"';

// Same type scale as the invite page (measured from a published Notion page, dark mode).
const h2 = "text-[30px] font-semibold leading-[1.3] mb-1 scroll-mt-6";
const h3 = "text-2xl font-semibold leading-[1.3] mt-8 mb-1";
const h4 = "text-xl font-semibold leading-[1.3] mt-6 mb-1";
const p = "text-base leading-6 py-2";
const list = "pl-6 py-1";
const li = "text-base leading-6 py-1 pl-1";

// **bold**, *italic* and [label](href) inside one string. "#id" and "/path" links stay on the site
// (plain <a>: the paths already carry their locale, e.g. /ko/creator-guide).
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/).map((chunk, i) => {
    const bold = chunk.match(/^\*\*([^*]+)\*\*$/)?.[1];
    if (bold !== undefined) return <strong key={i} className="font-semibold">{inline(bold)}</strong>;
    const italic = chunk.match(/^\*([^*]+)\*$/)?.[1];
    if (italic !== undefined) return <em key={i}>{inline(italic)}</em>;
    const link = chunk.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const [, label, href] = link;
      const external = href.startsWith("http");
      return (
        <a key={i} href={href} className={link_class} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {label}
        </a>
      );
    }
    return chunk;
  });
}

function GuideImg({ img, className }: { img: GuideImage; className?: string }) {
  return (
    <Image
      src={img.src}
      width={img.width}
      height={img.height}
      alt={img.alt}
      className={`w-full h-auto rounded-lg ${className ?? ""}`}
    />
  );
}

function Blocks({ blocks }: { blocks: GuideBlock[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        if ("h3" in b) return <h3 key={i} className={h3}>{inline(b.h3)}</h3>;
        if ("h4" in b) return <h4 key={i} className={h4}>{inline(b.h4)}</h4>;
        if ("p" in b) return <p key={i} className={p}>{inline(b.p)}</p>;
        if ("ol" in b) return <ol key={i} className={`list-decimal ${list}`}>{b.ol.map((t, j) => <li key={j} className={li}>{inline(t)}</li>)}</ol>;
        if ("ul" in b) return <ul key={i} className={`list-disc ${list}`}>{b.ul.map((t, j) => <li key={j} className={li}>{inline(t)}</li>)}</ul>;
        if ("callout" in b) {
          return (
            <div key={i} className="my-2 flex gap-3 rounded-xl px-5 py-3" style={{ backgroundColor: "rgba(255, 255, 255, 0.06)" }}>
              <span className="text-xl leading-6 py-2" aria-hidden>{b.callout}</span>
              <div className="min-w-0"><Blocks blocks={b.body} /></div>
            </div>
          );
        }
        if ("img" in b) return <div key={i} className="py-2"><GuideImg img={b.img} /></div>;
        if ("side" in b) {
          return (
            <div key={i} className="flex gap-5 items-start">
              <div className="flex-1 min-w-0"><Blocks blocks={b.side.body} /></div>
              <div className="w-[28%] max-w-[180px] shrink-0 py-2"><GuideImg img={b.side.img} /></div>
            </div>
          );
        }
        return (
          <div key={i} className="grid grid-cols-3 items-start gap-3 md:gap-5 py-2">
            {b.gallery.map((img, j) => (
              <figure key={j}>
                <GuideImg img={img} />
                <figcaption className="pt-2 text-sm leading-5" style={{ color: "rgba(240, 239, 237, 0.6)" }}>{img.caption}</figcaption>
              </figure>
            ))}
          </div>
        );
      })}
    </>
  );
}

export default async function CreatorGuidePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const doc = doc_for(locale);
  const sections = doc.groups.flatMap((g) => g.sections);
  const divider = "border-t my-12";
  const divider_color = { borderColor: "rgba(255, 255, 255, 0.12)" };

  return (
    <div className="min-h-screen overflow-x-clip" style={{ backgroundColor: "#18181C", color: "rgb(240, 239, 237)", fontFamily: NOTION_FONT }}>
      <header className="px-6 pt-5 md:px-8">
        <Link href="/" className="inline-block">
          <Image src="/wordmark-white.svg" alt="Candid" width={60} height={30} className="hover:opacity-80 transition-opacity" />
        </Link>
      </header>

      <main className="mx-auto max-w-[720px] px-6 pt-16 pb-32 md:pt-24 [word-break:keep-all]">
        <h1 className="text-[32px] md:text-[40px] font-bold leading-[1.2] mb-4">{doc.title}</h1>
        <p className={p}>{inline(doc.intro)}</p>
        <p className={p} style={{ color: "rgba(240, 239, 237, 0.6)" }}>{doc.last_updated}</p>
        <p className={p}>{inline(doc.other_language)}</p>

        <nav className="mt-8">
          <p className="text-sm font-semibold uppercase tracking-wide pb-2" style={{ color: "rgba(240, 239, 237, 0.6)" }}>{doc.contents}</p>
          {doc.groups.map((g) => (
            <div key={g.title} className="py-2">
              <p className="text-base leading-6 font-semibold py-1">{g.title}</p>
              {g.sections.map((s) => (
                <a key={s.id} href={`#${s.id}`} className="flex gap-2 text-base leading-6 py-1 pl-1 hover:opacity-80">
                  <span aria-hidden>{s.icon}</span>
                  <span className={link_class}>{s.title}</span>
                </a>
              ))}
            </div>
          ))}
        </nav>

        {sections.map((s) => (
          <section key={s.id}>
            <hr className={divider} style={divider_color} />
            <h2 id={s.id} className={h2}>{s.icon} {s.title}</h2>
            <Blocks blocks={s.blocks} />
          </section>
        ))}

        <hr className={divider} style={divider_color} />
        <p className={p}>{inline(doc.footer)}</p>
      </main>
    </div>
  );
}
