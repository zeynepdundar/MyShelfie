import type { Book } from "./book";

/* ============================================================================
   CSV dışa aktarma — web ve mobil aynı kodu kullanır. Dosya cihazda üretilir.

   Kitaplar: her şey tek dosyada; sütun adları dilden bağımsız (İngilizce) ve
   içe aktarmanın (importCsv) tanıdığı adlar. MyShelfie'den alınan dosya geri
   yüklendiğinde durum, puan ve favori kaybolmaz.
     Title, Author, ISBN, Pages, Status, Start Date, End Date, Rating,
     Favorite, Notes, Date Added
   Status: read | currently-reading | to-read (Goodreads ile aynı adlar).

   Alıntılar ayrı dosyada:
     Book Title, Author, Quote, Page, Notes, Date Added
   ========================================================================== */

export const BOOK_COLUMNS = [
  "Title",
  "Author",
  "ISBN",
  "Pages",
  "Status",
  "Start Date",
  "End Date",
  "Rating",
  "Favorite",
  "Notes",
  "Date Added",
] as const;

export const QUOTE_COLUMNS = ["Book Title", "Author", "Quote", "Page", "Notes", "Date Added"] as const;

type Cell = string | number | boolean | null | undefined;

/** Excel'in Türkçe karakterleri doğru açması için dosyanın başına eklenir. */
export const CSV_BOM = "﻿";

/** YYYY-MM-DD; geçersiz ya da boşsa boş hücre. */
function isoDate(value?: string | null) {
  if (!value) return "";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString().slice(0, 10);
}

/**
 * Tek hücreyi CSV'ye uygun hâle getirir:
 * - "=", "+", "-", "@" ile başlayan metin Excel'de formül gibi çalışmasın
 *   diye başına tek tırnak eklenir (CSV injection).
 * - Virgül, tırnak ya da satır sonu içeren hücre tırnak içine alınır.
 */
function escapeCell(value: Cell) {
  if (value === null || value === undefined) return "";
  let text = typeof value === "boolean" ? (value ? "yes" : "no") : String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function toCsv(header: readonly string[], rows: Cell[][]) {
  return [header as readonly Cell[], ...rows].map((row) => row.map(escapeCell).join(",")).join("\r\n");
}

/** Bitiş tarihi olan kitap okunmuştur (API ve uygulamalardaki kuralla aynı). */
function statusOf(book: Book) {
  if (book.endDate || book.dateRead) return "read";
  if (book.wantToRead) return "to-read";
  return "currently-reading";
}

export function booksToCsv(books: Book[]) {
  return toCsv(
    BOOK_COLUMNS,
    books.map((book) => [
      book.title,
      book.author,
      book.isbn ?? "",
      book.pages || "",
      statusOf(book),
      isoDate(book.startDate),
      isoDate(book.endDate || book.dateRead),
      book.rating || "",
      Boolean(book.isFavorite),
      book.notes,
      isoDate(book.dateAdded),
    ])
  );
}

export function quotesToCsv(books: Book[]) {
  const rows = books
    .flatMap((book) => (book.quotes ?? []).map((quote) => ({ book, quote })))
    .sort((a, b) => (a.quote.dateAdded ?? "").localeCompare(b.quote.dateAdded ?? ""))
    .map(({ book, quote }) => [book.title, book.author, quote.text, quote.page ?? "", quote.notes, isoDate(quote.dateAdded)]);
  return toCsv(QUOTE_COLUMNS, rows);
}

/** Dosya adı: myshelfie-books-2026-12-04.csv */
export function exportFileName(kind: "books" | "quotes", date = new Date()) {
  return `myshelfie-${kind}-${date.toISOString().slice(0, 10)}.csv`;
}
