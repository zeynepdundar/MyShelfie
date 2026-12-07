"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, BarChart3, Check, Library, TrendingUp } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CONTACT_EMAIL } from "@/lib/legal";
import { AppStoreBadge } from "@/components/landing/app-store-badge";
import { INSTAGRAM_URL } from "@/lib/seo";
import {
  LibraryPreview,
  Screenshot,
  SearchPreview,
  StatsPreview,
  TreasuresPreview,
} from "@/components/landing/app-previews";

/* ============================================================================
   Landing sayfası ( / )
   Oturum açmamış ziyaretçiye gösterilir. Bölümler: üst menü → ilk ekran →
   üç temel fayda → özellik satırları → son çağrı → footer.
   ========================================================================== */

/**
 * Gerçek ekran görüntüleri. Bir dosyayı public/landing/ altına koyup yolunu
 * buraya yazarsan (ör. "/landing/library-en.png") o bölümde çizilmiş önizleme
 * yerine görüntü kullanılır. Boş bırakılanlar önizlemeyle gösterilir.
 */
const SCREENSHOTS: Record<"library" | "search" | "stats" | "treasures", string | undefined> = {
  library: undefined,
  search: undefined,
  stats: undefined,
  treasures: undefined,
};

const LOCALES = [
  { code: "en", label: "English" },
  { code: "tr", label: "Türkçe" },
] as const;

interface LandingPageProps {
  /** Kayıt formu olmadan misafir olarak başlatır. */
  onGetStarted: () => void;
  /** Hesabı olan kullanıcıyı giriş ekranına götürür. */
  onSignIn: () => void;
  /** Misafir hesabı açılırken true. */
  starting?: boolean;
}

export function LandingPage({ onGetStarted, onSignIn, starting = false }: LandingPageProps) {
  const t = useTranslations("landing");

  const startButton = (size: "default" | "lg", className?: string) => (
    <Button
      type="button"
      onClick={onGetStarted}
      disabled={starting}
      size={size}
      className={cn("gap-3", className)}
    >
      {starting ? t("starting") : t("cta")}
      <ArrowRight aria-hidden className="size-4" />
    </Button>
  );

  return (
    /* Uygulamanın içiyle aynı dil: krem zemin, koyu kahve metin, Fraunces
       başlıklar, bal altını buton; bordo yalnızca kapanış bandında ve footer'da
       (uygulamadaki sol menünün rengi). */
    <div className="relative isolate min-h-dvh w-full overflow-x-clip bg-[var(--sf-cream)] text-white">
      <LandingNav onSignIn={onSignIn} />

      {/* --- İlk ekran ------------------------------------------------------ */}
      <section
        aria-labelledby="landing-heading"
        className="relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 px-6 pb-20 pt-10 sm:px-10 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:px-16 lg:pb-28 lg:pt-16"
      >
        <div className="max-w-xl">
          <p className="mb-6 text-xs font-semibold uppercase tracking-[0.2em] text-accent-ink">
            {t("hero.eyebrow")}
          </p>
          <h1
            id="landing-heading"
            className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl"
          >
            {t("hero.titleStart")}{" "}
            <span className="block font-normal italic text-accent-ink">{t("hero.titleEnd")}</span>
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-white/75 sm:text-lg">
            {t("hero.description")}
          </p>

          <div className="mt-9">
            {startButton("lg", "w-full sm:w-auto")}
            <p className="mt-4 text-sm text-white/65">
              {t("hero.haveAccount")}{" "}
              <button
                type="button"
                onClick={onSignIn}
                className="font-medium text-accent-ink underline decoration-accent-ink/40 underline-offset-4 transition-colors hover:decoration-accent-ink"
              >
                {t("hero.signIn")}
              </button>
            </p>
          </div>
          <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/65">
            {(["free", "noSignup", "languages"] as const).map((key) => (
              <li key={key} className="flex items-center gap-1.5">
                <Check aria-hidden className="h-4 w-4 text-accent-ink" />
                {t(`hero.points.${key}`)}
              </li>
            ))}
          </ul>
          <AppStoreBadge className="mt-7" />
        </div>

        <div className="relative">
          {/* Önizlemenin arkasındaki sıcak ışık */}
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-8 -z-10 rounded-full bg-accent-strong/15 blur-3xl"
          />
          <Screenshot src={SCREENSHOTS.library} label={t("previews.library")} active="library" className="lg:rotate-[0.6deg]">
            <LibraryPreview />
          </Screenshot>
        </div>
      </section>

      {/* --- İlk ekranın altındaki bölümler: aynı krem zeminde, ince bir ayraçla */}
      <div className="border-t border-white/10">
        {/* --- Üç temel fayda ----------------------------------------------- */}
        <section
          aria-label={t("benefits.label")}
          className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-4 px-6 pb-8 pt-16 sm:px-10 md:grid-cols-3 lg:px-16 lg:pt-20"
        >
          {(
            [
              { key: "organize", icon: Library },
              { key: "progress", icon: TrendingUp },
              { key: "habits", icon: BarChart3 },
            ] as const
          ).map(({ key, icon: Icon }) => (
            <div key={key} className="rounded-card border border-[var(--sf-edge)] bg-[var(--sf-ivory)] p-6 shadow-card">
              <span className="sf-icon-badge">
                <Icon aria-hidden className="h-5 w-5" />
              </span>
              <h2 className="mt-5 font-display text-lg font-semibold tracking-tight">{t(`benefits.${key}.title`)}</h2>
              <p className="mt-2 text-sm leading-relaxed text-white/65">{t(`benefits.${key}.body`)}</p>
            </div>
          ))}
        </section>

        {/* --- Özellik anlatımı --------------------------------------------- */}
        <section
          id="features"
          aria-labelledby="features-heading"
          className="mx-auto w-full max-w-7xl scroll-mt-24 px-6 py-16 sm:px-10 lg:px-16 lg:py-24"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-ink">
              {t("features.eyebrow")}
            </p>
            <h2
              id="features-heading"
              className="mt-4 font-display text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              {t("features.title")}
            </h2>
          </div>

          <div className="mt-16 flex flex-col gap-20 lg:mt-20 lg:gap-28">
            <FeatureRow
              index={1}
              title={t("features.library.title")}
              body={t("features.library.body")}
              preview={
                <Screenshot src={SCREENSHOTS.library} label={t("previews.library")} active="library">
                  <LibraryPreview compact />
                </Screenshot>
              }
            />
            <FeatureRow
              index={2}
              reverse
              title={t("features.search.title")}
              body={t("features.search.body")}
              preview={
                <Screenshot src={SCREENSHOTS.search} label={t("previews.search")} active="library">
                  <SearchPreview />
                </Screenshot>
              }
            />
            <FeatureRow
              index={3}
              title={t("features.stats.title")}
              body={t("features.stats.body")}
              preview={
                <Screenshot src={SCREENSHOTS.stats} label={t("previews.stats")} active="stats">
                  <StatsPreview />
                </Screenshot>
              }
            />
            <FeatureRow
              index={4}
              reverse
              title={t("features.treasures.title")}
              body={t("features.treasures.body")}
              preview={
                <Screenshot src={SCREENSHOTS.treasures} label={t("previews.treasures")} active="treasures">
                  <TreasuresPreview />
                </Screenshot>
              }
            />
          </div>
        </section>

        {/* --- Son çağrı ---------------------------------------------------- */}
        <section aria-labelledby="final-heading" className="px-6 pb-20 sm:px-10 lg:px-16 lg:pb-28">
          {/* Bordo kapanış bandı: uygulamadaki sol menünün rengi */}
          <div className="sf-on-dark relative mx-auto max-w-4xl overflow-hidden rounded-panel bg-[var(--sf-burgundy)] px-6 py-14 text-center shadow-panel sm:px-12 sm:py-16">
            <h2 id="final-heading" className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              {t("final.title")}
            </h2>
            <p className="mx-auto mt-4 max-w-md text-white/70">{t("final.body")}</p>
            <div className="mt-8 flex justify-center">{startButton("lg", "w-full sm:w-auto")}</div>
          </div>
        </section>

        <LandingFooter />
      </div>
    </div>
  );
}

/* --- Üst menü ------------------------------------------------------------- */

function LandingNav({ onSignIn }: Pick<LandingPageProps, "onSignIn">) {
  const t = useTranslations("landing");
  const [scrolled, setScrolled] = useState(false);

  // Sayfa kaydırılınca menü koyu cama döner; en üstte fotoğrafla bütünleşir
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 12);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b transition-colors duration-300",
        scrolled ? "border-white/10 bg-[#fef9f4]/95 backdrop-blur-md" : "border-transparent"
      )}
    >
      <nav className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-4 sm:px-10 lg:px-16">
        <a href="#" className="flex shrink-0 items-center gap-2.5 sm:gap-3" onClick={() => window.scrollTo({ top: 0 })}>
          {/* Logo, uygulamadaki gibi bordo zemin üstünde */}
          <span className="flex size-10 items-center justify-center rounded-tile bg-[var(--sf-burgundy)]">
            <Image src="/logo-books.svg" alt="" width={24} height={24} />
          </span>
          <span className="font-display text-lg font-light italic tracking-tight sm:text-xl">MyShelfie</span>
        </a>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <a
            href="#features"
            className="hidden rounded-full px-4 py-2 text-sm font-medium text-white/80 transition-colors hover:text-white sm:inline-flex"
          >
            {t("nav.features")}
          </a>
          {/* Sade bordo bağlantı: sayfadaki tek dolu altın buton "Start your bookshelf" kalsın */}
          <button
            type="button"
            onClick={onSignIn}
            className="ml-1 rounded-full px-4 py-2 text-sm font-semibold text-accent-ink underline-offset-4 transition-colors hover:underline"
          >
            {t("nav.signIn")}
          </button>
        </div>
      </nav>
    </header>
  );
}

/* --- Özellik satırı ------------------------------------------------------- */

function FeatureRow({
  index,
  title,
  body,
  preview,
  reverse = false,
}: {
  index: number;
  title: string;
  body: string;
  preview: ReactNode;
  reverse?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-20">
      <div className={cn("max-w-md", reverse && "lg:order-2 lg:justify-self-start")}>
        <span className="font-display text-5xl font-light italic text-accent-ink/70">
          {String(index).padStart(2, "0")}
        </span>
        <h3 className="mt-3 font-display text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h3>
        <p className="mt-4 text-base leading-relaxed text-white/70">{body}</p>
      </div>
      <div className={cn("w-full max-w-xl", reverse ? "lg:order-1" : "lg:justify-self-end")}>{preview}</div>
    </div>
  );
}

/* --- Footer --------------------------------------------------------------- */

/** Instagram simgesi (lucide marka ikonlarını kaldırdı). */
function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  );
}

function LandingFooter() {
  const t = useTranslations("landing.footer");
  const legal = useTranslations("legal");
  const locale = useLocale();

  return (
    <footer className="sf-on-dark mt-4 bg-[var(--sf-burgundy)]">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-8 text-sm text-white/60 sm:px-10 md:flex-row md:items-center lg:px-16">
        <div className="flex items-center gap-2">
          <Image src="/logo-books.svg" alt="" width={20} height={20} />
          <span>© {new Date().getFullYear()} MyShelfie</span>
        </div>

        <div className="flex items-center gap-4">
          <AppStoreBadge height={40} />
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("instagram")}
            title={t("instagram")}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 transition-colors hover:border-white/50 hover:text-white"
          >
            <InstagramIcon className="h-[18px] w-[18px]" />
          </a>
        </div>

        <nav aria-label={t("label")} className="flex flex-wrap gap-x-5 gap-y-2 md:ml-auto">
          <Link href={`/${locale}/privacy`} className="transition-colors hover:text-white">
            {legal("privacyLink")}
          </Link>
          <Link href={`/${locale}/terms`} className="transition-colors hover:text-white">
            {legal("termsLink")}
          </Link>
          <Link href={`/${locale}/support`} className="transition-colors hover:text-white">
            {legal("supportLink")}
          </Link>
          <a href={`mailto:${CONTACT_EMAIL}`} className="transition-colors hover:text-white">
            {t("contact")}
          </a>
        </nav>

        <div className="sf-segmented" role="group" aria-label={t("language")}>
          {LOCALES.map((option) => (
            <Link
              key={option.code}
              href={`/${option.code}`}
              lang={option.code}
              aria-current={option.code === locale ? "true" : undefined}
              className="sf-segmented-item px-3 py-1 text-xs"
            >
              {option.label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
