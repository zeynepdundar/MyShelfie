import type { Metadata } from "next";
import { ReactNode } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import ReduxProvider from '@/components/providers/redux-provider';
import { AuthProvider } from '@/components/providers/auth-provider';
import { QueryProvider } from '@/components/providers/query-provider';
import '../globals.css';
import { HomeLayout } from "@/components/layout/HomeLayout";


import { APP_STORE_ID, SITE_URL } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });

  const lang = locale === "tr" ? "tr" : "en";
  const description = t("description");
  const title = t("title");
  // Paylaşım önizlemesi (LinkedIn, WhatsApp, X...): görseller public/og/ altında
  const image = {
    url: `/og/${lang}.jpg`,
    width: 1200,
    height: 630,
    alt: "MyShelfie",
  };

  return {
    metadataBase: new URL(SITE_URL),
    // Arama sonuçlarında büyük görsel önizlemesine izin ver
    robots: { googleBot: { "max-image-preview": "large" } },
    title,
    description,
    openGraph: {
      type: "website",
      siteName: "MyShelfie",
      title,
      description,
      url: `/${lang}`,
      locale: lang === "tr" ? "tr_TR" : "en_US",
      alternateLocale: lang === "tr" ? "en_US" : "tr_TR",
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image.url],
    },
    // canonical ve hreflang her sayfanın kendi metadata'sında (lib/seo.ts)
    // iPhone Safari'de sayfanın üstünde "App Store'da aç" bandı (Smart App Banner)
    itunes: { appId: APP_STORE_ID },
    // Bordo zeminli PNG/ICO: beyaz arka planda (Google arama sonuçları, Search
    // Console) da seçilsin. Google favicon için 48px'in katı kare görsel ister.
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "48x48" },
        { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
        { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
      ],
      shortcut: "/favicon.ico",
      apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
    },
  };
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  const messages = await getMessages();

  return (
    <html lang={locale}>
      <body className="font-sans">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ReduxProvider>
            <QueryProvider>
              <AuthProvider>
                <HomeLayout>{children}</HomeLayout>
              </AuthProvider>
            </QueryProvider>
          </ReduxProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );  
}
