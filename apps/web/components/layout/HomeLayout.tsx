'use client';

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useSelector } from "react-redux";

import type { RootState } from "@/lib/store";
import { PageLoading } from "@/components/ui/glass";
import { Sidebar, SidebarMobileBar } from "./Sidebar";
import { BookPanelProvider } from "@/components/books/BookPanel";

/** Uygulamadaki gerçek sayfalar. Yeni bir sayfa eklenince buraya da eklenmeli. */
const KNOWN_ROUTES = ["/", "/stats", "/treasures", "/recap", "/account", "/privacy", "/terms", "/support"];

/** Oturum açmadan da görülebilen sayfalar. */
const PUBLIC_ROUTES = ["/", "/privacy", "/terms", "/support"];

interface LayoutProps {
  children: ReactNode;
}

export function HomeLayout({ children }: LayoutProps) {
  const status = useSelector((state: RootState) => state.auth.status);
  const pathname = usePathname();
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("nav");

  const withoutLocale =
    pathname.replace(/^\/(en|tr)(?=\/|$)/, "").replace(/\/+$/, "") || "/";

  // Kök sayfa kendi içinde karşılama/giriş ekranını yönetiyor; korumalı olan
  // diğer sayfalar oturum kapanınca oraya dönmeli, yoksa boş sayfada kalınır.
  // Tanımlı olmayan yollar 404 sayfasını gösterir; oturum olmasa da oraya
  // yönlendirilmemeli, yoksa kullanıcı "sayfa bulunamadı" mesajını hiç görmez.
  const isKnownRoute = KNOWN_ROUTES.includes(withoutLocale);
  const isPublicRoute = PUBLIC_ROUTES.includes(withoutLocale) || !isKnownRoute;
  const isResolved = status === "authenticated" || status === "unauthenticated";

  useEffect(() => {
    if (status === "unauthenticated" && !isPublicRoute) {
      router.replace(`/${locale}`);
    }
  }, [status, isPublicRoute, locale, router]);

  if (!isResolved && !isPublicRoute) {
    return <PageLoading label={t("checkingSession")} />;
  }

  if (status !== "authenticated") {
    if (!isPublicRoute) {
      // Yönlendirme tamamlanana kadar boş sayfa yerine yükleniyor durumu
      return <PageLoading label={t("checkingSession")} />;
    }
    // Herkese açık sayfalar (landing, gizlilik...) oturum okunmadan da HTML'e
    // girer: arama motorları ve JS çalıştırmayan tarayıcılar içeriği görsün.
    // Oturum okunana kadar içerik görünmez tutulur (visibility: hidden) ve
    // üstünde yükleniyor durumu durur; böylece giriş yapmış kullanıcı
    // yenilemede bir an karşılama ekranını görmez. <main> her iki durumda
    // aynı konumda kaldığı için sayfa yeniden kurulmaz.
    return (
      <>
        <main className={isResolved ? undefined : "invisible"}>{children}</main>
        {!isResolved && (
          <div className="fixed inset-0 z-50">
            <PageLoading label={t("checkingSession")} />
          </div>
        )}
      </>
    );
  }

  // Kitap paneli oturum açıkken her sayfada açılabilir (kitaba tıklayınca)
  return (
    <BookPanelProvider>
      <div className="relative z-10 flex min-h-full">
        <Sidebar />
        <div className="min-w-0 flex-1">
          <SidebarMobileBar />
          <main>{children}</main>
        </div>
      </div>
    </BookPanelProvider>
  );
}
