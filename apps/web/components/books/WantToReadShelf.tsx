"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import type { Book } from "@shelfie/types";

import { BookCover } from "@/components/books/BookCover";

interface WantToReadShelfProps {
  title: string;
  books: Book[];
  coverCache: Record<string, string | undefined>;
  startLabel: string;
  countLabel: string;
  prevLabel: string;
  nextLabel: string;
  onStart: (bookId: string) => void;
  /** Kapağa ya da ada tıklayınca kitap panelini açar. */
  onOpen?: (bookId: string) => void;
}

/**
 * Okumak istediklerim rafı. Yalnızca listede en az bir kitap varken gösterilir
 * (bkz. library-page); ilk kitapla birlikte yumuşak bir girişle belirir. Rengi kullanıcının kendi kapakları getirir:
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
  prevLabel,
  nextLabel,
  onStart,
  onOpen,
}: WantToReadShelfProps) {
  /* Kaydırma okları: yalnızca raf taşınca görünür; başta sol, sonda sağ pasif. */
  const listRef = useRef<HTMLUListElement>(null);
  const [scroll, setScroll] = useState({
    overflow: false,
    canPrev: false,
    canNext: false,
  });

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
    el.scrollBy({
      left: direction * el.clientWidth * 0.85,
      behavior: "smooth",
    });
  };

  const arrowClass =
    "inline-flex size-10 items-center justify-center rounded-full border-[1.5px] transition-colors duration-200 enabled:border-accent-ink enabled:text-accent-ink enabled:hover:bg-[var(--sf-seg-hover)] disabled:cursor-default disabled:border-[#d9cfc4] disabled:text-[#c7bcae] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sf-burgundy)]";

  return (
    <section
      className="sf-shelf-reveal min-w-0"
      aria-labelledby="want-to-read-title"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2
            id="want-to-read-title"
            className="font-display text-2xl font-semibold tracking-tight"
          >
            {title}
          </h2>
          <span className="rounded-full border border-[var(--sf-edge)] px-2.5 py-0.5 text-xs text-white/60">
            {countLabel}
          </span>
        </div>
        {/* Rafta ayrı ekle butonu yok: sayfanın üstündeki ana "Add book" yeterli. */}
        {scroll.overflow && (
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

      <div className="relative">
        {/* Raf kapakların ARKASINDA çizilir. Kapağın alt kenarı üst yüzeyin tam
              ortasına (12 px derinliğin 6. px'i) oturur: kitap yüzeyin ortasından
              duvara yaslanır, yüzeyin ön yarısı ve ön kenar önünde görünür. */}
        <div
          aria-hidden
          className="sf-shelf pointer-events-none absolute left-0 right-0 top-[176px]"
        >
          <div className="sf-shelf-wall" />
          <div className="sf-shelf-top" />
          <div className="sf-shelf-front" />
        </div>
        <ul
          ref={listRef}
          className="relative z-10 flex snap-x snap-proximity scroll-px-8 gap-7 overflow-x-auto px-8 pb-1 pt-2 [scrollbar-width:none] sm:gap-9 [&::-webkit-scrollbar]:hidden"
        >
          {books.map((book) => (
            <li key={book.id} className="w-[116px] shrink-0 snap-start">
              {/* Üzerine gelince (ya da klavyeyle/dokunarak odaklanınca) kapak hafifçe
                      kalkar ve "Okumaya başla" görünür. Dokunmatikte kapağa dokunmak
                      odaklar, buton çıkar. */}
              <div
                className="group relative cursor-pointer"
                tabIndex={0}
                aria-label={book.title}
                onClick={(event) => {
                  // "Okumaya başla" butonu kendi işini yapar; kapağın geri kalanı paneli açar
                  if ((event.target as HTMLElement).closest("button")) return;
                  onOpen?.(book.id);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && event.target === event.currentTarget) onOpen?.(book.id);
                }}
              >
                {/* Kitabın rafa bastığı yerdeki gölge (yalnızca kapağın altında) */}
                <span aria-hidden className="sf-book-contact" />
                <div className="relative rounded-r-[4px] transition-transform duration-200 group-hover:-translate-y-1 group-focus-within:-translate-y-1">
                  <BookCover
                    src={book.coverUrl || coverCache[book.id]}
                    alt=""
                    size="card"
                    className="!h-[174px] !w-[116px] shadow-[4px_5px_10px_-5px_rgba(40,18,6,0.45)]"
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
              {/* Ad, rafın altında ortalı (rafın kapağı aştığı ~24 px + boşluk) */}
              <button
                type="button"
                onClick={() => onOpen?.(book.id)}
                className="mt-[36px] line-clamp-2 w-full text-center font-display text-sm font-semibold leading-snug hover:underline"
              >
                {book.title}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
