import type { Book, Quote } from "@shelfie/types";

/* ============================================================================
   Yıllık okuma özeti: bir yılın bitirilen kitaplarından hesaplanır.
   Kitap, bitiş tarihi (endDate, yoksa dateRead) o yıl olanlardır; istatistik,
   hedef ve özet aynı kurala bakar.
   ========================================================================== */

export type RecapQuote = Quote & { book: Book };

export interface Recap {
  year: number;
  books: Book[];
  pages: number;
  /** Kalpli olanlardan en yüksek puanlı; yoksa en yüksek puanlı. */
  favorite: Book | null;
  longest: Book | null;
  /** Kartta varsayılan alıntı (quotes[0]). */
  quote: RecapQuote | null;
  /** O yıl kaydedilen tüm alıntılar; varsayılan seçilen başta. */
  quotes: RecapQuote[];
  quoteCount: number;
  /** En yüksek puanlı kitap (eşitlikte en son biten); puan yoksa null. */
  topRated: Book | null;
  /** Ay ay bitirilen kitap sayısı (0 = Ocak). */
  months: number[];
}

const finishDay = (book: Book) => (book.endDate ?? book.dateRead ?? "").slice(0, 10);

export function buildRecap(all: Book[], year: number): Recap {
  const prefix = String(year);
  const books = all
    .filter((b) => finishDay(b).startsWith(prefix))
    .sort((a, b) => finishDay(a).localeCompare(finishDay(b)));

  const byRatingThenLatest = (a: Book, b: Book) =>
    (b.rating ?? 0) - (a.rating ?? 0) || finishDay(b).localeCompare(finishDay(a));

  const hearted = books.filter((b) => b.isFavorite).sort(byRatingThenLatest);
  const rated = books.filter((b) => (b.rating ?? 0) > 0).sort(byRatingThenLatest);
  const favorite = hearted[0] ?? rated[0] ?? null;

  const longest = books.reduce<Book | null>((max, b) => (b.pages > (max?.pages ?? 0) ? b : max), null);

  // O yıl kaydedilen alıntılar (tüm kitaplardan); önce favori kitabınki, sonra en yenisi
  const quotes = all
    .flatMap((book) => (book.quotes ?? []).map((q) => ({ ...q, book })))
    .filter((q) => q.dateAdded.startsWith(prefix))
    .sort((a, b) => b.dateAdded.localeCompare(a.dateAdded));
  const quote = (favorite && quotes.find((q) => q.book.id === favorite.id)) || quotes[0] || null;
  const ordered = quote ? [quote, ...quotes.filter((q) => q.id !== quote.id)] : quotes;

  const months = Array.from({ length: 12 }, () => 0);
  for (const b of books) months[Number(finishDay(b).slice(5, 7)) - 1] += 1;

  return {
    year,
    books,
    pages: books.reduce((sum, b) => sum + (b.pages || 0), 0),
    favorite,
    longest: longest && longest.pages > 0 ? longest : null,
    quote,
    quotes: ordered,
    quoteCount: quotes.length,
    topRated: rated[0] ?? null,
    months,
  };
}

/** Özet girişi bu tarihlerde öne çıkar: 1 Aralık – 15 Ocak. */
export function recapSeasonYear(now = new Date()): number | null {
  const month = now.getMonth();
  if (month === 11) return now.getFullYear();
  if (month === 0 && now.getDate() <= 15) return now.getFullYear() - 1;
  return null;
}
