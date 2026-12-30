import { isCandidtutorsHost } from "@/lib/canonical-hosts";
import { SITE_URL } from "@/lib/seo-rules";

// robots.txt per domain (plan site-seo-geo 7.4 item 1). Everyone may crawl, and no crawler is named: all AI
// crawlers are welcome (assumption 3). Blocked: store hops, the PostHog proxy and the API — their buttons are nofollow
// too. /stored-pages: the crawlers' copies answer at the real addresses only. Locale-prefixed store hops (/ko/download…) are the same hops. Never noarchive / nocache / nosourceinfo
// anywhere: they pull pages out of Copilot answers and Naver's AI source text.
const BLOCKED = ["/download", "/*/download", "/qr", "/*/qr", "/redirects/", "/lx/", "/api/", "/stored-pages"];

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const host = (request.headers.get("host") ?? "").toLowerCase().split(":")[0];
  const lines = ["User-agent: *", "Allow: /", ...BLOCKED.map((p) => `Disallow: ${p}`)];
  // candidtutors.co's own short file: its pages point at their joincandid.co copies, so it lists no sitemap.
  if (!isCandidtutorsHost(host)) lines.push("", `Sitemap: ${SITE_URL}/sitemap.xml`);
  return new Response(`${lines.join("\n")}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, s-maxage=3600" },
  });
}
