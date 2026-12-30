import type { Metadata } from "next";
import { alt, contentType, size } from "@/app/lesson/[id]/opengraph-image";
import LessonPage, { lessonMetadata } from "@/components/LessonPage";
import { LESSON_CRAWLER } from "@/lib/posthog-server";
import { storedLocale } from "../../stored-locale";

type Props = { params: Promise<{ locale: string; id: string }> };

// None at build time: each page is made on its first visit, then kept.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await storedLocale(params);
  const { id } = await params;
  const url = `/lesson/${id}/opengraph-image?${process.env.LESSON_SHARE_IMAGE_VERSION}`;
  return lessonMetadata(id, locale, { url, type: contentType, ...size, alt });
}

export default async function StoredLesson({ params }: Props) {
  const locale = await storedLocale(params);
  return <LessonPage id={(await params).id} locale={locale} query={{}} visitor={LESSON_CRAWLER} />;
}
