import LessonShell from "@/components/LessonShell";
import { getLessonVisitor } from "@/lib/posthog-server";
import { lessonLocale } from "@/lib/seo-metadata";

export default async function LessonLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <LessonShell locale={await lessonLocale()} visitor={await getLessonVisitor()}>{children}</LessonShell>;
}
