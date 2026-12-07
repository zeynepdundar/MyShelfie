import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  // Ortak paket TypeScript kaynağı olarak geliyor (ör. @shelfie/types/importCsv)
  transpilePackages: ["@shelfie/types"],
  // Instagram biyografisindeki kısa adres: kaynak ölçümü için ?ref ile Türkçe ana sayfaya
  async rewrites() {
    // Firebase giriş sayfasını kendi alan adımızdan sunar (lib/firebase.ts › authDomain).
    // Popup başka alan adında açılınca tarayıcıların üçüncü taraf depolama kısıtları
    // Google girişini bozabiliyor; Firebase'in önerdiği çözüm bu proxy.
    return [
      {
        source: "/__/auth/:path*",
        destination: "https://shelfie-7bb6c.firebaseapp.com/__/auth/:path*",
      },
    ];
  },
  async redirects() {
    return [{ source: "/ig", destination: "/tr?ref=instagram", permanent: false }];
  },
};

export default withNextIntl(nextConfig);
