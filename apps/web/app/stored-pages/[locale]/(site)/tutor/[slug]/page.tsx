import type { Metadata } from "next";
import { alt, contentType, size } from "@/app/[locale]/tutor/[slug]/opengraph-image";
import TutorPage, { tutorMetadata } from "@/components/TutorPage";
import { SITE_CRAWLER } from "@/lib/posthog-server";
import { storedLocale } from "../../../stored-locale";

type Props = { params: Promise<{ locale: string; slug: string }> };

// None at build time: each page is made on its first visit, then kept.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await storedLocale(params);
  const { slug } = await params;
  const url = `/${locale}/tutor/${slug}/opengraph-image?${process.env.TUTOR_SHARE_IMAGE_VERSION}`;
  return tutorMetadata(locale, slug, { url, type: contentType, ...size, alt });
}

export default async function StoredTutor({ params }: Props) {
  const locale = await storedLocale(params);
  return <TutorPage locale={locale} slug={(await params).slug} host="joincandid.co" query={{}} visitor={SITE_CRAWLER} />;
}
