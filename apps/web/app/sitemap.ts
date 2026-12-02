import type { MetadataRoute } from "next";

/** Herkese açık sayfalar. Uygulama sayfaları (stats, treasures, account) giriş gerektirdiği için dışarıda. */
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://myshelfie.space";
const LOCALES = ["en", "tr"] as const;
const PAGES = [
  { path: "", priority: 1, changeFrequency: "weekly" },
  { path: "/support", priority: 0.5, changeFrequency: "monthly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap(({ path, priority, changeFrequency }) =>
    LOCALES.map((locale) => ({
      url: `${SITE_URL}/${locale}${path}`,
      changeFrequency,
      priority,
      alternates: {
        languages: Object.fromEntries(LOCALES.map((l) => [l, `${SITE_URL}/${l}${path}`])),
      },
    })),
  );
}
