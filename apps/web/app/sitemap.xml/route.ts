import { SITE_URL } from "@/lib/seo-rules";
import { SITEMAP_SECTIONS, xmlResponse } from "@/lib/sitemap";

// Hand-written sitemap index (plan site-seo-geo 7.4 item 2): Next.js writes no index itself, and its own root
// sitemap file would clash with one, so the three children live under /sitemaps/.
export function GET() {
  return xmlResponse([
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...SITEMAP_SECTIONS.map((s) => `  <sitemap><loc>${SITE_URL}/sitemaps/${s}.xml</loc></sitemap>`),
    "</sitemapindex>",
    "",
  ].join("\n"));
}
