'use client';

import { useMemo, useState } from "react";
import type { Book } from "@shelfie/types";
import { useBooks } from "@/lib/booksQueries";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { BookTree } from "@/components/recap/BookTree";
import { useTranslations, useLocale } from "next-intl";
import { MyChart } from "../books/chartx";
import {
  SectionHeader,
  PageLoading,
  StatCard,
} from "@/components/ui/glass";
import { isBookFinished } from "@/lib/bookStatus";


/** Grafiğin yıl listesine girebilecek en eski yıl (daha eskisi yazım hatası sayılır). */
const MIN_YEAR = 1900;

function getRelevantDate(book: Book) {
  return book.endDate || book.dateRead || book.dateAdded;
}

function getBookDate(book: Book) {
  const relevantDate = getRelevantDate(book);

  if (!relevantDate) {
    return null;
  }

  const parsedDate = new Date(relevantDate);

  return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
}

export function StatsPage() {
  const t = useTranslations("stats");
  const recapT = useTranslations("recap");
  const locale = useLocale();
  const errorT = useTranslations("errors.books");
  const navT = useTranslations("nav");

  const { books, isLoading, error } = useBooks();
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());

  const currentYear = new Date().getFullYear();

  /**
   * Grafikte seçilebilecek yıllar: yalnızca içinde bitirilmiş kitap olan yıllar
   * (grafik de yalnızca bitirilenleri gösterir; bitmemiş kitabın eklenme tarihi
   * boş bir yıl getirmesin) + her zaman bu yıl. Arada boş kalan yıllar listede
   * yok. 1900'den önceki ve gelecekteki tarihler (CSV yazım hataları) elenir.
   */
  const availableYears = useMemo(() => {
    const years = new Set<number>([currentYear]);

    books.forEach((book) => {
      if (!isBookFinished(book)) return;
      const bookDate = getBookDate(book);
      if (!bookDate) return;
      const year = bookDate.getFullYear();
      if (year >= MIN_YEAR && year <= currentYear) years.add(year);
    });

    return Array.from(years).sort((left, right) => right - left);
  }, [books, currentYear]);

  const completedBooks = books.filter((book) => isBookFinished(book));
  const favoriteBooks = books.filter((book) => book.isFavorite);
  const selectedYearCompletedBooks = completedBooks.filter((book) => {
    const bookDate = getBookDate(book);
    return bookDate !== null && bookDate.getFullYear() === selectedYear;
  });

  const pagesThisSelectedYear = selectedYearCompletedBooks.reduce(
    (sum, book) => sum + (book.pages || 0),
    0
  );
  const completionRate = books.length
    ? Math.round((completedBooks.length / books.length) * 100)
    : 0;
  const averagePagesPerCompletedBookInSelectedYear = selectedYearCompletedBooks.length
    ? Math.round(pagesThisSelectedYear / selectedYearCompletedBooks.length)
    : 0;

  if (isLoading) {
    return <PageLoading label={navT("checkingSession")} />;
  }

  const summaryCards = [
    {
      title: t("stats.totalBooks"),
      value: books.length,
      note: `${books.length - completedBooks.length} ${t("inProgressBooks")}`,
    },
    {
      title: t("completedThisYear"),
      value: selectedYearCompletedBooks.length,
      note: `${selectedYear}`,
    },
    {
      title: t("pagesThisYear"),
      value: pagesThisSelectedYear.toLocaleString(locale),
      note: `${averagePagesPerCompletedBookInSelectedYear} avg / book`,
    },
    {
      title: t("stats.favoriteBooks"),
      value: favoriteBooks.length,
      note: `${completionRate}% ${t("completionRate")}`,
    },
  ];

  return (
    <div className="sf-page">
      <div className="sf-container">
        {/* Sayfa başlığı */}
        <header className="sf-page-header">
          <div>
            <h1 className="sf-title-page">{navT("stats")}</h1>
            <p className="sf-page-header-sub">{t("subtitle")}</p>
          </div>
        </header>

        {/* Özet istatistikler */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card) => (
            <StatCard
              key={card.title}
              label={card.title}
              value={card.value}
              note={card.note}
            />
          ))}
        </div>

        {error && (
          <div className="sf-alert-error">
            {errorT.has(error) ? errorT(error) : errorT("unknown")}
          </div>
        )}

        {/* Yıllık grafik — başlık dışarıda, grafik cam kartın içinde */}
        <section className="min-w-0">
          <SectionHeader
            title={t("yearlyStats")}
            description={t("yearlyStatsHint")}
            action={
              <div className="flex flex-wrap items-center gap-3">
              {/* Kalıcı giriş: seçili yılın özeti (yıl boyu, arşiv gibi) */}
              {selectedYearCompletedBooks.length > 0 && (
                <Link href={`/${locale}/recap?year=${selectedYear}`} className="sf-pill font-semibold hover:bg-control">
                  <BookTree className="h-4 w-4" simple />
                  {recapT("share")}
                </Link>
              )}
              {availableYears.length === 1 ? (
                /* Tek yıl varsa seçilecek bir şey yok: menü yerine sade etiket */
                <span className="sf-pill">
                  <CalendarDays className="h-3.5 w-3.5 text-accent-ink" />
                  <span className="font-semibold">{availableYears[0]}</span>
                </span>
              ) : (
              <label className="sf-pill">
                <CalendarDays className="h-3.5 w-3.5 text-accent-ink" />
                <span>{t("chartYear")}</span>
                <select
                  value={selectedYear}
                  onChange={(event) => setSelectedYear(Number(event.target.value))}
                  className="bg-transparent font-semibold text-white outline-none"
                  aria-label={t("chartYear")}
                >
                  {availableYears.map((year) => (
                    <option key={year} value={year} className="bg-[var(--sf-ivory)] text-[var(--sf-espresso)]">
                      {year}
                    </option>
                  ))}
                </select>
              </label>
              )}
              </div>
            }
          />
          {/* Kart grafiğin içinde: veri varsa grafik kartla gelir, boşsa kart yok */}
          <MyChart year={selectedYear} />
        </section>
      </div>
    </div>
  );
}
