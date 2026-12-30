import type { Metadata } from "next";
import { headers } from "next/headers";
import TutorPage, { tutorMetadata } from "@/components/TutorPage";
import { getSiteVisitor } from "@/lib/posthog-server";

// Per visitor. Crawlers get the same page from app/stored-pages/[locale]/(site)/tutor/[slug].
type Props = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  return tutorMetadata(locale, slug);
}

export default async function Page({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  const host = (await headers()).get("host") ?? "";
  return <TutorPage locale={locale} slug={slug} host={host} query={await searchParams} visitor={await getSiteVisitor()} />;
}
