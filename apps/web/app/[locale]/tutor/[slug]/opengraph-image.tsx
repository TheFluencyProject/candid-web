import { ImageResponse } from "next/og";
import { fetchTutor } from "@/lib/api";

// Link-preview card for every tutor page (Adam 12/02): Candid wordmark top-left on the
// site background, the tutor's profile pic in the middle. No name: the page title carries it.

export const revalidate = 604800; // 1 week

export const alt = "Learn on Candid";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

const BG = "#18181C";
const WORDMARK_URL = "https://joincandid.co/wordmark-white.svg";

export default async function Image({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { slug } = await params;
  // Throws on transient API errors so Next keeps the last good cached image (see lesson OG).
  const tutor = await fetchTutor(slug, "en");
  // ImageResponse can't decode WebP, so take the first photo that isn't one (Mia's large is WebP).
  const photo =
    [tutor?.large_profile_picture_url, tutor?.profile_picture_url].find(
      (url) => url && !/\.webp(\?|$)/i.test(url)
    ) ?? null;

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          height: "100%",
          position: "relative",
          backgroundColor: BG,
        }}
      >
        <img
          src={WORDMARK_URL}
          width={133}
          height={35}
          style={{ position: "absolute", top: 40, left: 48 }}
        />
        {photo && (
          <img
            src={photo}
            width={400}
            height={400}
            style={{ borderRadius: 200, objectFit: "cover" }}
          />
        )}
      </div>
    ),
    {
      ...size,
      headers: {
        "Cache-Control": "public, max-age=604800, immutable",
      },
    }
  );
}
