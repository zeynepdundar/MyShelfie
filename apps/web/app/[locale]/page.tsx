import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { HomePage } from "@/components/pages/home-page";
import { APP_STORE_URL, INSTAGRAM_URL, SITE_URL, pageAlternates } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: pageAlternates(locale) };
}

/**
 * Kök sayfa: oturum varsa Kütüphane, yoksa landing. Landing sunucuda da
 * üretilir (HomeLayout), böylece arama motorları içeriği HTML'de görür.
 */
export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });

  // Google'a uygulamanın ne olduğunu anlatan yapısal veri
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "MyShelfie",
    description: t("description"),
    url: `${SITE_URL}/${locale === "tr" ? "tr" : "en"}`,
    applicationCategory: "LifestyleApplication",
    operatingSystem: "Web, iOS",
    inLanguage: ["en", "tr"],
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    image: `${SITE_URL}/og/${locale === "tr" ? "tr" : "en"}.jpg`,
    sameAs: [APP_STORE_URL, INSTAGRAM_URL],
  };

  // Arama sonuçlarında alan adı yerine "MyShelfie" görünsün (Google site adı)
  const websiteLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "MyShelfie",
    alternateName: ["My Shelfie", "myshelfie.space"],
    url: `${SITE_URL}/`,
    sameAs: [INSTAGRAM_URL],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteLd).replace(/</g, "\\u003c") }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <HomePage />
    </>
  );
}
