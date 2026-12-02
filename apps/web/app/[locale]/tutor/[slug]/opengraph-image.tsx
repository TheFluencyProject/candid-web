import { ImageResponse } from "next/og";
import { fetchTutor } from "@/lib/api";
import { capitalize } from "@/lib/i18n-helpers";

// Link-preview card for every tutor page (Adam 12/02): Candid wordmark top-left on the
// site background, the tutor's profile pic in the middle, "<Language> with <Name>" under it.
// Text stays English on both locales: ImageResponse's built-in font has no Hangul.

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
          flexDirection: "column",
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
          width={202}
          height={53}
          style={{ position: "absolute", top: 48, left: 56 }}
        />
        {photo && (
          <img
            src={photo}
            width={340}
            height={340}
            style={{ borderRadius: 170, objectFit: "cover", border: "6px solid #89FFB4" }}
          />
        )}
        {tutor && (
          <div
            style={{
              display: "flex",
              marginTop: 36,
              color: "#FFFFFF",
              fontSize: 56,
              fontWeight: 700,
            }}
          >
            {`${capitalize(tutor.teaching_language)} with ${tutor.name}`}
          </div>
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
