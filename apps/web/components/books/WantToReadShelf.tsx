'use client';

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play, Plus } from "lucide-react";
import type { Book } from "@shelfie/types";

import { BookCover } from "@/components/books/BookCover";

interface WantToReadShelfProps {
  title: string;
  books: Book[];
  coverCache: Record<string, string | undefined>;
  startLabel: string;
  countLabel: string;
  emptyLabel: string;
  addLabel: string;
  prevLabel: string;
  nextLabel: string;
  onStart: (bookId: string) => void;
  onAdd: () => void;
}

/**
 * Okumak istediklerim rafı. Rengi kullanıcının kendi kapakları getirir:
 * kapaklar soldan başlayarak önden dizilir, altlarında kitap adı; rafın kalanı
 * boş kalır ki her eklemede dolduğu hissedilsin. Kapaklar perspektifli ahşap
 * rafın üst yüzeyinde durur; yüzey ve ön kenar önlerinde görünür. Adları rafın
 * altında ortalı serif. Kapağın üzerine gelince "Okumaya başla" çıkar;
 * başlatılan kitap Okuduklarım listesine geçer.
 */
export function WantToReadShelf({
  title,
  books,
  coverCache,
  startLabel,
  countLabel,
  emptyLabel,
  addLabel,
  prevLabel,
  nextLabel,
  onStart,
  onAdd,
}: WantToReadShelfProps) {
  const isEmpty = books.length === 0;

  /* Kaydırma okları: yalnızca raf taşınca görünür; başta sol, sonda sağ pasif. */
  const listRef = useRef<HTMLUListElement>(null);
  const [scroll, setScroll] = useState({ overflow: false, canPrev: false, canNext: false });

  const updateScroll = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setScroll({
      overflow: max > 2,
      canPrev: el.scrollLeft > 2,
      canNext: el.scrollLeft < max - 2,
    });
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    updateScroll();
    el.addEventListener("scroll", updateScroll, { passive: true });
    const observer = new ResizeObserver(updateScroll);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", updateScroll);
      observer.disconnect();
    };
  }, [updateScroll, books.length]);

  /** Görünen alanın ~%85'i kadar kaydırır; snap kapağın başına oturtur. */
  const scrollByPage = (direction: 1 | -1) => {
    const el = listRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.85, behavior: "smooth" });
  };

  const arrowClass =
    "inline-flex size-10 items-center justify-center rounded-full border-[1.5px] transition-colors duration-200 enabled:border-accent-ink enabled:text-accent-ink enabled:hover:bg-[var(--sf-seg-hover)] disabled:cursor-default disabled:border-[#d9cfc4] disabled:text-[#c7bcae] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sf-burgundy)]";

  return (
    <section className="min-w-0" aria-labelledby="want-to-read-title">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 id="want-to-read-title" className="font-display text-2xl font-semibold tracking-tight">
            {title}
          </h2>
          {!isEmpty && (
            <span className="rounded-full border border-[var(--sf-edge)] px-2.5 py-0.5 text-xs text-white/60">
              {countLabel}
            </span>
          )}
        </div>
        {/* Raf doluyken ayrı ekle butonu yok: sayfanın üstündeki ana "Add book" yeterli.
            Boş rafta ise rafı doldurmaya yönlendiren tek buton aşağıda. */}
        {!isEmpty && scroll.overflow && (
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => scrollByPage(-1)}
              disabled={!scroll.canPrev}
              aria-label={prevLabel}
              className={arrowClass}
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={2.25} />
            </button>
            <button
              type="button"
              onClick={() => scrollByPage(1)}
              disabled={!scroll.canNext}
              aria-label={nextLabel}
              className={arrowClass}
            >
              <ChevronRight className="h-5 w-5" strokeWidth={2.25} />
            </button>
          </div>
        )}
      </div>

      {isEmpty ? (
        /* Boş raf: kısa çizgi, tek cümle, tek eylem — az yer kaplar */
        <div className="flex flex-col items-start gap-4">
          <p className="text-sm text-white/60">{emptyLabel}</p>
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--sf-edge)] bg-[var(--sf-ivory)] px-4 py-2 text-sm font-semibold text-accent-ink shadow-[0_1px_2px_rgba(43,30,26,0.05)] transition-colors hover:bg-[var(--sf-seg-hover)]"
          >
            <Plus className="h-4 w-4" />
            {addLabel}
          </button>
          <div aria-hidden className="sf-shelf pointer-events-none w-72">
            <div className="sf-shelf-wall" />
            <div className="sf-shelf-top" />
            <div className="sf-shelf-front" />
          </div>
        </div>
      ) : (
        <div className="relative">
          {/* Raf kapakların ARKASINDA çizilir. Kapağın alt kenarı üst yüzeyin tam
              ortasına (18 px derinliğin 9. px'i) oturur: kitap yüzeyin ortasından
              duvara yaslanır, yüzeyin ön yarısı ve ön kenar önünde görünür. */}
          <div aria-hidden className="sf-shelf pointer-events-none absolute left-0 right-0 top-[224px]">
            <div className="sf-shelf-wall" />
            <div className="sf-shelf-top" />
            <div className="sf-shelf-front" />
          </div>
          <ul ref={listRef} className="relative z-10 flex snap-x snap-proximity scroll-px-10 gap-10 overflow-x-auto px-10 pb-1 pt-2 [scrollbar-width:none] sm:gap-12 [&::-webkit-scrollbar]:hidden">
            {books.map((book) => (
                <li key={book.id} className="w-[150px] shrink-0 snap-start">
                  {/* Üzerine gelince (ya da klavyeyle/dokunarak odaklanınca) kapak hafifçe
                      kalkar ve "Okumaya başla" görünür. Dokunmatikte kapağa dokunmak
                      odaklar, buton çıkar. */}
                  <div className="group relative" tabIndex={0} aria-label={book.title}>
                    {/* Kitabın rafa bastığı yerdeki gölge (yalnızca kapağın altında) */}
                    <span aria-hidden className="sf-book-contact" />
                    <div className="relative rounded-r-[4px] transition-transform duration-200 group-hover:-translate-y-1 group-focus-within:-translate-y-1">
                      <BookCover
                        src={book.coverUrl || coverCache[book.id]}
                        alt=""
                        size="card"
                        className="!h-[225px] !w-[150px] shadow-[6px_6px_14px_-6px_rgba(40,18,6,0.5)]"
                      />
                      {/* Kapağın alt kısmını koyulaştıran perde: buton her kapak renginde seçilsin */}
                      <div
                        aria-hidden
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 rounded-b-[2px] bg-[linear-gradient(180deg,rgba(30,15,8,0)_0%,rgba(30,15,8,0.55)_60%,rgba(30,15,8,0.75)_100%)] opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100"
                      />
                      <div className="absolute inset-x-1.5 bottom-2 flex justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
                        <button
                          type="button"
                          onClick={() => onStart(book.id)}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-accent-strong px-2 py-1.5 text-xs font-semibold text-on-accent shadow-[0_4px_12px_-2px_rgba(0,0,0,0.45)] ring-1 ring-[rgba(254,249,244,0.7)] transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sf-burgundy)]"
                        >
                          <Play className="h-3.5 w-3.5" />
                          {startLabel}
                        </button>
                      </div>
                    </div>
                  </div>
                  {/* Ad, rafın altında ortalı (rafın kapağı aştığı ~39 px + boşluk) */}
                  <p className="mt-[54px] line-clamp-2 text-center font-display text-base font-semibold leading-snug">
                    {book.title}
                  </p>
                </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
