import LessonShell from "@/components/LessonShell";
import { LESSON_CRAWLER } from "@/lib/posthog-server";
import { storedLocale, type StoredParams } from "../stored-locale";

export const revalidate = 3600; // STORED_PAGE_SECONDS

export default async function StoredLessonLayout({ children, params }: { children: React.ReactNode; params: StoredParams }) {
  return <LessonShell locale={await storedLocale(params)} visitor={LESSON_CRAWLER}>{children}</LessonShell>;
}
