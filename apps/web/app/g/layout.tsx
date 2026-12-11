import type { Metadata } from "next";
import AnonAnalytics from "@/components/AnonAnalytics";

// /g/… stay up for people, out of the search index (plan site-seo-geo 7.2).
export const metadata: Metadata = { robots: { index: false, follow: true } };

export default function GroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <meta name="color-scheme" content="dark" />
      </head>
      <body>
        <AnonAnalytics>{children}</AnonAnalytics>
      </body>
    </html>
  );
}
