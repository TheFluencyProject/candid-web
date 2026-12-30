import type { Metadata } from "next";
import LessonPage, { lessonMetadata } from "@/components/LessonPage";
import { getLessonVisitor } from "@/lib/posthog-server";
import { lessonLocale } from "@/lib/seo-metadata";

// Per visitor. Crawlers get the same page from app/stored-pages/[locale]/lesson/[id].
type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

// English at /lesson/{id}, another language at /{locale}/lesson/{id} (the middleware rewrites it here).
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return lessonMetadata((await params).id, await lessonLocale());
}

export default async function Page({ params, searchParams }: Props) {
  return <LessonPage id={(await params).id} locale={await lessonLocale()} query={await searchParams} visitor={await getLessonVisitor()} />;
}
