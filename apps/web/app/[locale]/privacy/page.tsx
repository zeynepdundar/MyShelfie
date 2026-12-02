import type { Metadata } from "next";

import { pageAlternates } from "@/lib/seo";

import { PrivacyPage } from "@/components/pages/privacy-page";
import { privacyContent } from "@/components/legal/privacy-content";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const content = privacyContent[locale === "tr" ? "tr" : "en"];
  return { title: `${content.title} · MyShelfie`, alternates: pageAlternates(locale, "/privacy") };
}

export default function Privacy() {
  return <PrivacyPage />;
}
