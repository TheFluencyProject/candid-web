import { INDEXNOW_KEY, SITE_URL } from "@/lib/seo-rules";
import { sectionEntries } from "@/lib/sitemap";

// Daily IndexNow ping (plan site-seo-geo 7.4 item 13): one call tells Bing, Naver, Yandex and Seznam which
// addresses changed. Google takes no part. Run by Vercel Cron (vercel.json), which sends
// "Authorization: Bearer $CRON_SECRET". With no CRON_SECRET set in Vercel this refuses to run at all.
// ?all=1 (same secret) sends every address once, for the first run.
export const dynamic = "force-dynamic";

const DAY_MS = 25 * 60 * 60 * 1000; // a day plus an hour: Hobby crons fire anywhere in their hour

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "CRON_SECRET is not set" }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  if (process.env.VERCEL_ENV !== "production") return Response.json({ skipped: "not production" });

  const all = new URL(request.url).searchParams.get("all") === "1";
  const since = Date.now() - DAY_MS;
  const list = [
    ...(all ? await sectionEntries("pages") : []),
    ...(await sectionEntries("creators")),
    ...(await sectionEntries("lessons")),
  ];
  // Only addresses whose backend date says they changed since yesterday; pages without a date go on ?all=1 only.
  const urls = [...new Set(list
    .filter((e) => all || (e.lastModified && Date.parse(e.lastModified) >= since))
    .map((e) => e.url))].slice(0, 10000);
  if (urls.length === 0) return Response.json({ sent: 0 });

  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(SITE_URL).host,
      key: INDEXNOW_KEY,
      keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
      urlList: urls,
    }),
    signal: AbortSignal.timeout(20000),
  });
  console.log(`[indexnow] sent ${urls.length} → HTTP ${res.status}`);
  return Response.json({ sent: urls.length, status: res.status }, { status: res.ok ? 200 : 502 });
}
