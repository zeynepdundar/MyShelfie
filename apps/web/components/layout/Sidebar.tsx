"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Menu } from "lucide-react";

import { Button } from "@/components/ui/button";
import { darkGlassStyle } from "@/components/ui/glass";
import { UserMenu } from "@/components/layout/UserMenu";
import { RecapEntry } from "@/components/recap/RecapEntry";
import {
  LibraryIcon,
  StatsIcon,
  TreasuresIcon,
} from "@/components/icons/nav-icons";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations("nav");

  const withoutLocale =
    pathname.replace(/^\/(en|tr)(?=\/|$)/, "").replace(/\/+$/, "") || "/";

  const views = [
    { path: "/", label: t("library"), Icon: LibraryIcon },
    { path: "/stats", label: t("stats"), Icon: StatsIcon },
    { path: "/treasures", label: t("treasures"), Icon: TreasuresIcon },
  ];

  return (
    <>
      <div className="mb-8 flex flex-col items-center text-center">
        <div className="mb-0.5 flex items-center gap-2">
          <Image
            src="/logo-books.svg"
            alt=""
            width={24}
            height={24}
            className="shrink-0"
          />
          <p
            className="text-2xl font-light italic text-white"
            style={{ fontFamily: "var(--font-display)" }}
          >
            MyShelfie
          </p>
        </div>

        <p className="-mr-[0.1em] text-xs uppercase tracking-widest text-white/40">
          {t("tagline")}
        </p>
      </div>

      <nav className="mb-6 flex flex-col gap-1">
        {views.map((view) => {
          const isActive = withoutLocale === view.path;
          const Icon = view.Icon;

          return (
            <Link
              key={view.path}
              href={`/${locale}${view.path === "/" ? "" : view.path}`}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              /* Seçili satır: zemin hapı yok; solda kitap ayracı gibi altın dikey
                 çizgi, krem yarı kalın yazı, altın gravür ikon. İkon her satırda
                 yerinde kalır, sayfa değişince yazılar kaymaz. */
              className={`relative flex items-center gap-3 rounded-xl px-4 py-2.5 text-left text-sm transition-colors duration-200 ${
                isActive
                  ? "font-semibold text-white"
                  : "text-white/65 hover:bg-white/[0.06] hover:text-white"
              }`}
            >
              {isActive && (
                <span
                  aria-hidden
                  className="absolute left-0 top-1/2 h-[60%] w-[3px] -translate-y-1/2 rounded-full bg-accent-strong"
                />
              )}
              <Icon active={isActive} className="h-[26px] w-[26px] shrink-0" />
              {view.label}
            </Link>
          );
        })}
      </nav>

      {/* Yıl sonu özeti girişi (1 Aralık – 15 Ocak): menünün altında, belirdiğinde
          menü öğeleri yerinden kaymaz */}
      <RecapEntry onNavigate={onNavigate} />

      <UserMenu onNavigate={onNavigate} />

    </>
  );
}

export function Sidebar() {
  return (
    <aside
      className="sf-on-dark sticky top-0 z-10 hidden shrink-0 flex-col overflow-y-auto md:flex"
      style={{
        ...darkGlassStyle,
        width: 240,
        height: "100dvh",
        padding: "32px 16px",
      }}
    >
      <SidebarBody />
    </aside>
  );
}

export function SidebarMobileBar() {
  const locale = useLocale();
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);

  return (
    <div
      className="sf-on-dark sticky top-0 z-20 flex items-center justify-between px-4 py-3 md:hidden"
      style={darkGlassStyle}
    >
      <Link href={`/${locale}`} className="flex items-center gap-2">
        <Image src="/logo-books.svg" alt="" width={22} height={22} />
        <span
          className="text-lg font-light italic text-white"
          style={{ fontFamily: "var(--font-display)" }}
        >
          MyShelfie
        </span>
      </Link>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="rounded-full border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
          >
            <Menu className="h-5 w-5" />
            <span className="sr-only">{t("menu")}</span>
          </Button>
        </SheetTrigger>

        <SheetContent
          side="left"
          aria-describedby={undefined}
          className="sf-on-dark flex flex-col gap-0 overflow-y-auto text-white"
          style={{
            ...darkGlassStyle,
            width: 240,
            maxWidth: "100vw",
            height: "100dvh",
            padding: "32px 16px",
          }}
        >
          <SheetTitle className="sr-only">{t("menu")}</SheetTitle>
          <SidebarBody onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </div>
  );
}