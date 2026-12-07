"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { BookTree } from "@/components/recap/BookTree";
import { useBooks } from "@/lib/booksQueries";
import { buildRecap, recapSeasonYear } from "@/lib/recap";

const dismissKey = (year: number) => `myshelfie.recapDismissed.${year}`;

/**
 * Sol menüde, menü öğelerinin altında yıl sonu özeti girişi (1 Aralık – 15 Ocak).
 * Kapatılınca o yıl için bir daha çıkmaz; özet İstatistik'ten açılmaya devam eder.
 */
export function RecapEntry({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations("recap.entry");
  const locale = useLocale();
  const { books } = useBooks();
  const year = recapSeasonYear();
  const [dismissed, setDismissed] = useState(true);

  // localStorage yalnızca tarayıcıda: ilk çizimde gizli, sonra okunur (hydration uyumu)
  useEffect(() => {
    if (year === null) return;
    try {
      setDismissed(window.localStorage.getItem(dismissKey(year)) === "1");
    } catch {
      setDismissed(false);
    }
  }, [year]);

  const recap = useMemo(() => (year === null ? null : buildRecap(books, year)), [books, year]);
  if (year === null || dismissed || !recap) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(dismissKey(year), "1");
    } catch {
      /* depolama kapalıysa bu oturumda gizli kalır */
    }
  };

  const hasBooks = recap.books.length > 0;

  return (
    /* Ağaç üstte ortada, yazılar altında ortalı */
    <div className="relative mb-6 flex flex-col items-center gap-3 rounded-[18px] border-[1.5px] border-[rgba(214,172,96,0.75)] bg-[rgba(223,209,174,0.08)] px-4 pb-4 pt-5 text-center">
      <BookTree className="h-[64px] w-[64px]" />
      <div className="flex min-w-0 flex-col items-center gap-1">
        <span className="font-display text-[17px] font-semibold leading-tight text-white">
          {hasBooks ? t("title", { year }) : t("emptyTitle", { year })}
        </span>
        {hasBooks && (
          <span className="text-[12.5px] text-white/70">
            {t("summary", { books: recap.books.length, pages: recap.pages.toLocaleString(locale) })}
          </span>
        )}
        <Link
          href={`/${locale}/recap?year=${year}`}
          onClick={onNavigate}
          className="mt-1 text-sm font-semibold text-accent-strong hover:underline"
        >
          {hasBooks ? t("cta") : t("emptyCta")} →
        </Link>
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label={t("dismiss")}
        className="absolute right-1.5 top-1.5 inline-flex h-8 w-8 items-center justify-center rounded-full text-[#c98d9c] transition-colors hover:bg-white/[0.08]"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
