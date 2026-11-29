import type { ReactNode } from "react";
import Image from "next/image";
import { Link } from "@/i18n/routing";
import { CREATOR_GUIDE, type GuideBlock, type GuideDoc, type GuideImage } from "@/lib/creator-guide-copy";

// Shared by the guide's index page and its sub-pages. Styled like the creator invite page.

export function doc_for(locale: string): GuideDoc {
  return locale === "ko" ? CREATOR_GUIDE.ko : CREATOR_GUIDE.en;
}

// Root of the guide in this locale; sub-pages live at `${base}/${section id}`.
export function guide_base(locale: string): string {
  return locale === "ko" ? "/ko/creator-guide" : "/creator-guide";
}

// Notion-style link: same color as the text, faint underline.
export const link_class = "underline decoration-[rgba(240,239,237,0.35)] underline-offset-[3px] hover:decoration-[rgba(240,239,237,0.8)]";
export const muted = { color: "rgba(240, 239, 237, 0.6)" };

// Notion's own font stack.
const NOTION_FONT = 'ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI Variable Display", "Segoe UI", Helvetica, "Apple Color Emoji", Arial, sans-serif, "Segoe UI Emoji", "Segoe UI Symbol"';

// Same type scale as the invite page (measured from a published Notion page, dark mode).
export const h1 = "text-[32px] md:text-[40px] font-bold leading-[1.2] mb-4";
export const h2 = "text-2xl font-semibold leading-[1.3] mt-10 mb-1";
const h3 = "text-2xl font-semibold leading-[1.3] mt-8 mb-1";
const h4 = "text-xl font-semibold leading-[1.3] mt-6 mb-1";
export const p = "text-base leading-6 py-2";
const list = "pl-6 py-1";
const li = "text-base leading-6 py-1 pl-1";

// **bold**, *italic* and [label](href) inside one string. "#id" links go to that sub-page of the guide.
export function inline(text: string, base: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/).map((chunk, i) => {
    const bold = chunk.match(/^\*\*([^*]+)\*\*$/)?.[1];
    if (bold !== undefined) return <strong key={i} className="font-semibold">{inline(bold, base)}</strong>;
    const italic = chunk.match(/^\*([^*]+)\*$/)?.[1];
    if (italic !== undefined) return <em key={i}>{inline(italic, base)}</em>;
    const link = chunk.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const [, label, href] = link;
      if (href.startsWith("#")) return <a key={i} href={`${base}/${href.slice(1)}`} className={link_class}>{label}</a>;
      return <a key={i} href={href} target="_blank" rel="noopener noreferrer" className={link_class}>{label}</a>;
    }
    return chunk;
  });
}

function GuideImg({ img }: { img: GuideImage }) {
  return <Image src={img.src} width={img.width} height={img.height} alt={img.alt} className="w-full h-auto rounded-lg" />;
}

export function Blocks({ blocks, base }: { blocks: GuideBlock[]; base: string }) {
  const t = (text: string) => inline(text, base);
  return (
    <>
      {blocks.map((b, i) => {
        if ("h3" in b) return <h3 key={i} className={h3}>{t(b.h3)}</h3>;
        if ("h4" in b) return <h4 key={i} className={h4}>{t(b.h4)}</h4>;
        if ("p" in b) return <p key={i} className={p}>{t(b.p)}</p>;
        if ("ol" in b) return <ol key={i} className={`list-decimal ${list}`}>{b.ol.map((x, j) => <li key={j} className={li}>{t(x)}</li>)}</ol>;
        if ("ul" in b) return <ul key={i} className={`list-disc ${list}`}>{b.ul.map((x, j) => <li key={j} className={li}>{t(x)}</li>)}</ul>;
        if ("callout" in b) {
          return (
            <div key={i} className="my-2 flex gap-3 rounded-xl px-5 py-3" style={{ backgroundColor: "rgba(255, 255, 255, 0.06)" }}>
              <span className="text-xl leading-6 py-2" aria-hidden>{b.callout}</span>
              <div className="min-w-0"><Blocks blocks={b.body} base={base} /></div>
            </div>
          );
        }
        if ("img" in b) return <div key={i} className="py-2"><GuideImg img={b.img} /></div>;
        if ("side" in b) {
          return (
            <div key={i} className="flex gap-5 items-start">
              <div className="flex-1 min-w-0"><Blocks blocks={b.side.body} base={base} /></div>
              <div className="w-[28%] max-w-[180px] shrink-0 py-2"><GuideImg img={b.side.img} /></div>
            </div>
          );
        }
        return (
          <div key={i} className="grid grid-cols-3 items-start gap-3 md:gap-5 py-2">
            {b.gallery.map((img, j) => (
              <figure key={j}>
                <GuideImg img={img} />
                <figcaption className="pt-2 text-sm leading-5" style={muted}>{img.caption}</figcaption>
              </figure>
            ))}
          </div>
        );
      })}
    </>
  );
}

export function GuideShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen overflow-x-clip" style={{ backgroundColor: "#18181C", color: "rgb(240, 239, 237)", fontFamily: NOTION_FONT }}>
      <header className="px-6 pt-5 md:px-8">
        <Link href="/" className="inline-block">
          <Image src="/wordmark-white.svg" alt="Candid" width={60} height={30} className="hover:opacity-80 transition-opacity" />
        </Link>
      </header>
      <main className="mx-auto max-w-[720px] px-6 pt-16 pb-32 md:pt-24 [word-break:keep-all]">{children}</main>
    </div>
  );
}
