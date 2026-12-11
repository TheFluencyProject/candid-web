import { SITEMAP_SECTIONS, sectionEntries, urlsetXml, xmlResponse, type SitemapSection } from "@/lib/sitemap";

// Built per request from the backend (each fetch is cached for an hour). /sitemaps/lessons.xml is an empty list
// until GET /public/sitemap is live on the API.
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const section = file.replace(/\.xml$/, "") as SitemapSection;
  if (!file.endsWith(".xml") || !SITEMAP_SECTIONS.includes(section)) {
    return new Response("Not found", { status: 404 });
  }
  return xmlResponse(urlsetXml(await sectionEntries(section)));
}
