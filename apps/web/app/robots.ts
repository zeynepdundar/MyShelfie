import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://myshelfie.space";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Giriş gerektiren uygulama sayfaları aramada çıkmasın
      disallow: ["/*/stats", "/*/treasures", "/*/recap", "/*/account"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
