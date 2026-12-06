import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  // Ortak paket TypeScript kaynağı olarak geliyor (ör. @shelfie/types/importCsv)
  transpilePackages: ["@shelfie/types"],
  // Instagram biyografisindeki kısa adres: kaynak ölçümü için ?ref ile Türkçe ana sayfaya
  async redirects() {
    return [{ source: "/ig", destination: "/tr?ref=instagram", permanent: false }];
  },
};

export default withNextIntl(nextConfig);
