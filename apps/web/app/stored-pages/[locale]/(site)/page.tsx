import type { Metadata } from "next";
import HomePage, { homeMetadata } from "@/components/HomePage";
import { storedLocale, type StoredParams } from "../stored-locale";

type Props = { params: StoredParams };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return homeMetadata(await storedLocale(params));
}

export default async function StoredHome({ params }: Props) {
  return <HomePage locale={await storedLocale(params)} />;
}
