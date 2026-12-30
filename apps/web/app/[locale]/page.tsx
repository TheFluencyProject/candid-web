import type { Metadata } from "next";
import { headers } from "next/headers";
import { setRequestLocale } from "next-intl/server";
import { isLocale, routing, type Locale } from "@/i18n/routing";
import { isCandidtutorsHost } from "@/lib/canonical-hosts";
import { siteData } from "@/lib/structured-data";
import CandidtutorsLanding from "@/components/CandidtutorsLanding";
import JsonLd from "@/components/JsonLd";
import HomePage, { homeMetadata } from "@/components/HomePage";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

// candidtutors.co's home is its own page (plan site-seo-geo 3.1 assumption 1): its own address, title and line.
const CANDIDTUTORS_ORIGIN = "https://candidtutors.co";
const CANDIDTUTORS_TITLE = "Candid Tutors: A more human way to learn languages";
const CANDIDTUTORS_DESCRIPTION =
  "Candid Tutors help their students speak better than any AI could, with daily speaking practice built off the words they use every day.";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale: Locale = isLocale(raw) ? raw : routing.defaultLocale;
  if (isCandidtutorsHost((await headers()).get("host") ?? "")) {
    return {
      title: CANDIDTUTORS_TITLE,
      description: CANDIDTUTORS_DESCRIPTION,
      alternates: { canonical: CANDIDTUTORS_ORIGIN },
    };
  }
  return homeMetadata(locale);
}

export default async function Home({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const site_locale: Locale = isLocale(locale) ? locale : routing.defaultLocale;

  // Host-conditional: candidtutors.co/ keeps its stripped landing; joincandid.co
  // (+ previews + localhost) get the new simple landing. The old carousel lives
  // at /classic.
  const host = (await headers()).get("host") ?? "";
  if (isCandidtutorsHost(host)) {
    return (
      <>
        <JsonLd data={siteData(site_locale)} />
        <CandidtutorsLanding />
      </>
    );
  }

  return <HomePage locale={site_locale} />;
}
