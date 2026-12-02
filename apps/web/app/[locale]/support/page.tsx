import type { Metadata } from "next";

import { pageAlternates } from "@/lib/seo";

import { SupportPage } from "@/components/pages/support-page";
import { supportContent } from "@/components/legal/support-content";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const content = supportContent[locale === "tr" ? "tr" : "en"];
  return { title: `${content.title} · MyShelfie`, alternates: pageAlternates(locale, "/support") };
}

export default function Support() {
  return <SupportPage />;
}
