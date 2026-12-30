const createNextIntlPlugin = require("next-intl/plugin");

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Titles and descriptions always in the page's <head>, for every crawler, instead of streamed in later for user
  // agents not on Next's own list (GPTBot, ClaudeBot…). Plan site-seo-geo 7.4 item 6.
  htmlLimitedBots: /.*/,
  // Previews must never be indexed (Vercel already does this on *.vercel.app; this covers custom preview domains).
  async headers() {
    if (process.env.VERCEL_ENV !== "preview") return [];
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] }];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // 1y cache for /_next/image outputs — URLs are content-addressed; new content = new URL.
    minimumCacheTTL: 31536000,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "tfp-tutors.s3.us-west-1.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "*.cloudfront.net",
      },
    ],
  },
  // PostHog first-party proxy: ad blockers block *.posthog.com by domain, so the browser SDK only ever names our
  // origin. Here and not in middleware so the router forwards it without running our code, on tutor domains too.
  // Twin of POSTHOG_PROXY_PATH / POSTHOG_ASSETS_HOST / POSTHOG_HOST in lib/posthog-config.ts (this file can't import
  // TS). /static/ + /array/ are CDN bundles; everything else is ingestion/flags, so it stays last.
  async rewrites() {
    return [
      { source: "/lx/static/:path*", destination: "https://us-assets.i.posthog.com/static/:path*" },
      { source: "/lx/array/:path*", destination: "https://us-assets.i.posthog.com/array/:path*" },
      { source: "/lx/:path*", destination: "https://us.i.posthog.com/:path*" },
    ];
  },
  async redirects() {
    return [
      // English has no prefix. next-intl redirects /en itself, but only temporarily (307) and it has no setting for
      // it; permanent lets search engines pass the credit on (plan site-seo-geo 7.4 item 4). Runs before middleware.
      { source: "/en", destination: "/", permanent: true },
      { source: "/en/:path*", destination: "/:path*", permanent: true },
      {
        source: "/beta",
        destination: "https://testflight.apple.com/join/27TjqWk3",
        permanent: true,
      },
      // App Store redirects (/download, /join, /app, etc.) are handled in
      // middleware.ts so we can branch on User-Agent for non-iOS waitlist.
      // Tutor vanity redirects (/adam, /mia, /misshoney, /chan) are now DB-driven
      // usernames resolved at runtime in middleware.ts (joincandid.co/{username}).
      // /guide/:slug was renamed to /tutor/:slug (commit c4ce9b5). The short
      // links above used to 308 → /guide/:slug, and browsers cache permanent
      // redirects — so already-visited /adam etc. still point at /guide. Keep
      // this rule so those cached/bookmarked/indexed URLs resolve instead of
      // 404ing. Do NOT hard-cut /guide again.
      {
        source: "/guide/:slug",
        destination: "/tutor/:slug",
        permanent: true,
      },
      {
        source: "/ko/guide/:slug",
        destination: "/ko/tutor/:slug",
        permanent: true,
      },
    ];
  },
};

module.exports = withNextIntl(nextConfig);
