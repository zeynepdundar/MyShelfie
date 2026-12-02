import type { Book, Quote } from "@shelfie/types";

import { apiFetch } from "@/lib/api";
import type { ImportBook } from "@/lib/importCsv";

/* ============================================================================
   Kitap verisine erişim — tek kapı
   lib/booksQueries.ts yalnızca bu arayüzü bilir. Veri apps/api üzerinden Postgres'te
   durur (NEXT_PUBLIC_API_URL zorunlu). Firestore artık kullanılmıyor; eski
   kayıtlar migrate:firestore ile taşındı, kalıntıları hesap silinirken API siler.
   ========================================================================== */

export type NewBook = Omit<Book, "id" | "dateAdded">;
export type NewQuote = Pick<Quote, "text" | "page" | "notes">;
/** Sayfa ya da not null gönderilirse temizlenir. */
export type QuoteUpdate = { text?: string; page?: number | null; notes?: string | null };

export interface BooksRepo {
  list(): Promise<Book[]>;
  add(book: NewBook): Promise<Book>;
  /** Güncellenmiş alanları döndürür; reducer bunları mevcut kitabın üstüne yazar. */
  update(bookId: string, updates: Partial<Book>): Promise<Partial<Book>>;
  remove(bookId: string): Promise<void>;
  addQuote(bookId: string, quote: NewQuote): Promise<Quote>;
  /** Alıntının metnini, sayfasını ya da notunu değiştirir; güncel alıntıyı döner. */
  updateQuote(bookId: string, quoteId: string, updates: QuoteUpdate): Promise<Quote>;
  removeQuote(bookId: string, quoteId: string): Promise<void>;
  /** Toplu ekleme (CSV): hepsi ya da hiçbiri. Eklenen kitap sayısını döner. */
  importBooks(books: ImportBook[]): Promise<number>;
}

/** API'nin kitap gövdesinde kabul etmediği, sunucunun yönettiği alanlar. */
function bookBody(book: Partial<Book>) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, dateAdded, quotes, ...rest } = book;
  return rest;
}

export const booksRepo: BooksRepo = {
  list: () => apiFetch<Book[]>("/api/books"),

  add: (book) => apiFetch<Book>("/api/books", { method: "POST", body: bookBody(book) }),

  async update(bookId, updates) {
    const body = bookBody(updates);
    if (Object.keys(body).length === 0) return {};
    // Sunucu durum alanlarını tutarlı hâle getirebilir; tam kitabı geri al.
    return apiFetch<Book>(`/api/books/${encodeURIComponent(bookId)}`, {
      method: "PATCH",
      body,
    });
  },

  remove: (bookId) =>
    apiFetch<void>(`/api/books/${encodeURIComponent(bookId)}`, { method: "DELETE" }),

  addQuote: (bookId, quote) =>
    apiFetch<Quote>(`/api/books/${encodeURIComponent(bookId)}/quotes`, {
      method: "POST",
      body: quote,
    }),

  updateQuote: (bookId, quoteId, updates) =>
    apiFetch<Quote>(
      `/api/books/${encodeURIComponent(bookId)}/quotes/${encodeURIComponent(quoteId)}`,
      { method: "PATCH", body: updates }
    ),

  removeQuote: (bookId, quoteId) =>
    apiFetch<void>(
      `/api/books/${encodeURIComponent(bookId)}/quotes/${encodeURIComponent(quoteId)}`,
      { method: "DELETE" }
    ),

  async importBooks(books) {
    const { imported } = await apiFetch<{ imported: number }>("/api/books/import", {
      method: "POST",
      body: { books },
    });
    return imported;
  },
};
