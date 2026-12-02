import type { Metadata } from "next";

import { pageAlternates } from "@/lib/seo";

import { TermsPage } from "@/components/pages/terms-page";
import { termsContent } from "@/components/legal/terms-content";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const content = termsContent[locale === "tr" ? "tr" : "en"];
  return { title: `${content.title} · MyShelfie`, alternates: pageAlternates(locale, "/terms") };
}

export default function Terms() {
  return <TermsPage />;
}
