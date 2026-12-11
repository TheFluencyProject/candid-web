import type { MetadataRoute } from "next";

// Web manifest (plan site-seo-geo 7.4 item 14). "browser": a home-screen shortcut opens the site as it does today.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Candid",
    short_name: "Candid",
    start_url: "/",
    display: "browser",
    background_color: "#18181C",
    theme_color: "#18181C",
    icons: [
      { src: "/app-icon.png", sizes: "204x204", type: "image/png" },
      { src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
