'use client';

import { Play } from "lucide-react";
import type { Book } from "@shelfie/types";

import { BookCover } from "@/components/books/BookCover";

interface WantToReadShelfProps {
  title: string;
  books: Book[];
  coverCache: Record<string, string | undefined>;
  startLabel: string;
  countLabel: string;
  emptyLabel: string;
  onStart: (bookId: string) => void;
}

/**
 * Okumak istediklerim rafı: solda kitaplar, sağda raf fotoğrafı.
 * Kitap eklendikçe fotoğrafın görünen alanı daralır (fotoğraf ölçeklenmez); kitaplar kartı doldurunca satır yana
 * kayar ve fotoğraf kaydırmanın sonunda (en az 220 px) görünmeye devam eder.
 */
export function WantToReadShelf({
  title,
  books,
  coverCache,
  startLabel,
  countLabel,
  emptyLabel,
  onStart,
}: WantToReadShelfProps) {
  return (
    <section className="sf-on-dark relative min-w-0 overflow-hidden rounded-card border border-white/10 bg-[#1e1612] shadow-card">
      <div className="flex h-[260px] overflow-x-auto [scrollbar-color:rgba(254,249,244,0.25)_transparent] [scrollbar-width:thin]">
        <div className="flex shrink-0 flex-col gap-5 p-6 pr-8 sm:p-7 sm:pr-10">
          <div className="flex items-center gap-3">
            <h2
              className="text-2xl font-semibold tracking-tight text-white sm:text-3xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {title}
            </h2>
            <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-xs text-white/60">
              {countLabel}
            </span>
          </div>

          {books.length === 0 ? (
            <p className="max-w-[16rem] text-sm leading-relaxed text-white/60">
              {emptyLabel}
            </p>
          ) : (
            <ul className="flex gap-8">
              {books.map((book) => (
                <li key={book.id} className="flex w-[300px] shrink-0 gap-5">
                  <BookCover
                    src={book.coverUrl || coverCache[book.id]}
                    alt={book.title}
                    size="card"
                    className="!h-[156px] !w-[104px] shrink-0"
                  />
                  <div className="flex min-w-0 flex-col">
                    <p
                      className="line-clamp-2 text-lg font-semibold leading-snug text-white"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {book.title}
                    </p>
                    <p
                      className="mt-1 truncate text-[0.95rem] text-white/65"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {book.author}
                    </p>
                    <button
                      type="button"
                      onClick={() => onStart(book.id)}
                      className="mt-auto inline-flex w-fit items-center gap-2 rounded-xl border border-accent-strong/80 px-4 py-2 text-sm font-semibold text-accent-strong transition-colors duration-200 hover:bg-accent-strong hover:text-on-accent"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      <Play className="h-4 w-4" />
                      {startLabel}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Raf fotoğrafı: kalan genişliği doldurur, sol kenarı kart zeminine erir */}
        {/* Fotoğraf ölçeklenmez: yüksekliği kartla sabit, sağa yaslı. Alan daralınca
            yalnızca sol tarafı gizlenir, genişleyince açılır; görsel yerinden oynamaz. */}
        <div
          aria-hidden
          className="relative min-w-[220px] flex-1 bg-[length:auto_100%] bg-right bg-repeat-x"
          style={{ backgroundImage: "url(/want-shelf.jpg)" }}
        >
          <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#1e1612] to-transparent" />
        </div>
      </div>
    </section>
  );
}
