import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  // Ortak paket TypeScript kaynağı olarak geliyor (ör. @shelfie/types/importCsv)
  transpilePackages: ["@shelfie/types"],
};

export default withNextIntl(nextConfig);
