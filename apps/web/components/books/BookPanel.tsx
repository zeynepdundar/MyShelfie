"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Heart, Pencil, Plus, Trash2, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import type { Book, Quote } from "@shelfie/types";
import { BookCover } from "@/components/books/BookCover";
import { QuoteForm, type QuoteDraft } from "@/components/books/QuoteForm";
import { StarRating } from "@/components/books/StarRating";
import { Button } from "@/components/ui/button";
import { getBookStatus, type BookStatusKey } from "@/lib/bookStatus";
import { useBooks, useDeleteBook, useRemoveQuote, useUpdateBook } from "@/lib/booksQueries";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

/* ============================================================================
   Kitap paneli: bir kitaba tıklanınca sağdan açılır (Kütüphane, raf, Hazinem).
   Mobildeki kitap detayının web karşılığı: alıntılar, durum ve tarihler,
   puan, favori, notlar ve silme. Alanlar tek bir "Kaydet" ile yazılır;
   alıntılar kendi formlarıyla anında kaydedilir.
   ========================================================================== */

interface BookPanelContextValue {
  openBook: (bookId: string) => void;
}

const BookPanelContext = createContext<BookPanelContextValue | null>(null);

export function useBookPanel() {
  const value = useContext(BookPanelContext);
  if (!value) throw new Error("useBookPanel must be used inside BookPanelProvider");
  return value;
}

export function BookPanelProvider({ children }: { children: ReactNode }) {
  const [bookId, setBookId] = useState<string | null>(null);
  const { books } = useBooks();
  const book = bookId ? books.find((b) => b.id === bookId) ?? null : null;

  const openBook = useCallback((id: string) => setBookId(id), []);
  const value = useMemo(() => ({ openBook }), [openBook]);

  return (
    <BookPanelContext.Provider value={value}>
      {children}
      <Dialog.Root open={Boolean(book)} onOpenChange={(open) => !open && setBookId(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--sf-overlay)] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <Dialog.Content
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[30rem] flex-col border-l border-[var(--sf-edge)] bg-[var(--sf-cream)] text-ink shadow-panel outline-none data-[state=open]:animate-in data-[state=open]:slide-in-from-right"
            aria-describedby={undefined}
          >
            {/* key: başka kitaba geçince form baştan kurulur */}
            {book && <BookPanelBody key={book.id} book={book} books={books} onClose={() => setBookId(null)} />}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </BookPanelContext.Provider>
  );
}

/* --- Panel içeriği ---------------------------------------------------------- */

const STATUSES: BookStatusKey[] = ["wantToRead", "inProgress", "completed"];

const todayKey = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

interface Draft {
  title: string;
  author: string;
  pages: string;
  status: BookStatusKey;
  startDate: string;
  endDate: string;
  rating: number | null;
  isFavorite: boolean;
  notes: string;
}

function draftOf(book: Book): Draft {
  return {
    title: book.title,
    author: book.author,
    pages: book.pages ? String(book.pages) : "",
    status: getBookStatus(book),
    startDate: book.startDate?.slice(0, 10) ?? "",
    endDate: (book.endDate ?? book.dateRead ?? "").slice(0, 10),
    rating: book.rating ?? null,
    isFavorite: Boolean(book.isFavorite),
    notes: book.notes ?? "",
  };
}

function BookPanelBody({ book, books, onClose }: { book: Book; books: Book[]; onClose: () => void }) {
  const t = useTranslations("bookPanel");
  const statusT = useTranslations("book.status");
  const locale = useLocale();
  const updateBook = useUpdateBook();
  const deleteBook = useDeleteBook();
  const removeQuote = useRemoveQuote();

  const [draft, setDraft] = useState<Draft>(() => draftOf(book));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  /** null: form kapalı; "new": yeni alıntı; QuoteDraft: düzenleme */
  const [quoteForm, setQuoteForm] = useState<"new" | QuoteDraft | null>(null);
  const [confirmQuoteId, setConfirmQuoteId] = useState<string | null>(null);

  const initial = useMemo(() => draftOf(book), [book]);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  useEffect(() => {
    if (!savedNote) return;
    const timeout = window.setTimeout(() => setSavedNote(false), 2500);
    return () => window.clearTimeout(timeout);
  }, [savedNote]);

  const quotes = useMemo(
    () => [...(book.quotes ?? [])].sort((a, b) => b.dateAdded.localeCompare(a.dateAdded)),
    [book.quotes]
  );

  /** Durum değişince gereken tarihi bugünle doldur (kullanıcı değiştirebilir). */
  const changeStatus = (status: BookStatusKey) =>
    setDraft((d) => ({
      ...d,
      status,
      startDate: status === "inProgress" && !d.startDate ? todayKey() : d.startDate,
      endDate: status === "completed" && !d.endDate ? todayKey() : d.endDate,
    }));

  const validate = (): string | null => {
    if (!draft.title.trim() || !draft.author.trim()) return t("errors.required");
    const today = todayKey();
    if (draft.status === "completed" && !draft.endDate) return t("errors.endRequired");
    if (draft.startDate && draft.startDate > today) return t("errors.future");
    if (draft.status === "completed" && draft.endDate > today) return t("errors.future");
    if (draft.status === "completed" && draft.startDate && draft.startDate > draft.endDate)
      return t("errors.order");
    return null;
  };

  const save = async () => {
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setSaving(true);

    const completed = draft.status === "completed";
    const reading = draft.status === "inProgress";
    const updates = {
      title: draft.title.trim(),
      author: draft.author.trim(),
      pages: Number.parseInt(draft.pages, 10) || 0,
      isFavorite: draft.isFavorite,
      notes: draft.notes.trim() || null,
      wantToRead: draft.status === "wantToRead",
      isCompleted: completed,
      // İstek listesinde tarih tutulmaz; okunurken bitiş yok
      startDate: reading || completed ? draft.startDate || null : null,
      endDate: completed ? draft.endDate : null,
      dateRead: completed ? draft.endDate : null,
      ...(completed ? { rating: draft.rating } : {}),
    } as unknown as Partial<Book>;

    try {
      const saved = await updateBook.mutateAsync({ bookId: book.id, updates });
      // Sunucunun normalize ettiği değerlerle formu eşitle (kaydedilmemiş görünmesin)
      setDraft(draftOf({ ...book, ...(updates as Partial<Book>), ...saved } as Book));
      setSavedNote(true);
    } catch {
      setError(t("errors.saveFailed"));
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    deleteBook.mutate(book.id);
    onClose();
  };

  return (
    <>
      {/* Başlık */}
      <div className="flex items-start gap-4 border-b border-hairline px-4 py-5 sm:px-6">
        <BookCover src={book.coverUrl} alt="" size="sm" />
        <div className="min-w-0 flex-1">
          <Dialog.Title className="font-display text-xl font-semibold leading-snug text-ink">{book.title}</Dialog.Title>
          <p className="sf-body mt-1 truncate">{book.author}</p>
          <span className="sf-chip mt-3">{statusT(getBookStatus(book))}</span>
        </div>
        <Dialog.Close className="sf-icon-button shrink-0" aria-label={t("close")}>
          <X className="h-4 w-4" />
        </Dialog.Close>
      </div>

      <div className="flex-1 space-y-8 overflow-y-auto px-4 py-6 sm:px-6">
        {/* Alıntılar */}
        <section aria-labelledby="panel-quotes" className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 id="panel-quotes" className="font-display text-lg font-semibold text-ink">
              {t("quotes")}
            </h3>
            {quoteForm === null && (
              <Button size="sm" onClick={() => setQuoteForm("new")}>
                <Plus className="mr-1.5 h-4 w-4" />
                {t("addQuote")}
              </Button>
            )}
          </div>

          {quoteForm !== null && (
            <div className="rounded-tile border border-[var(--sf-edge)] bg-[var(--sf-ivory)] p-4">
              <QuoteForm
                variant="inline"
                books={books}
                fixedBookId={book.id}
                editing={quoteForm === "new" ? null : quoteForm}
                onCancel={() => setQuoteForm(null)}
                onSaved={() => setQuoteForm(null)}
              />
            </div>
          )}

          {quotes.length === 0 && quoteForm === null ? (
            <p className="sf-muted text-sm">{t("noQuotes")}</p>
          ) : (
            <ul className="space-y-3">
              {quotes.map((quote: Quote) => (
                <li key={quote.id} className="group rounded-tile border border-[var(--sf-edge)] bg-[var(--sf-ivory)] p-4">
                  <p className="font-hand text-lg leading-relaxed text-[var(--sf-burgundy)]">“{quote.text}”</p>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <p className="sf-meta">
                      {[quote.page ? t("page", { page: quote.page }) : null, formatDate(quote.dateAdded, locale)]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {confirmQuoteId === quote.id ? (
                      <div className="flex items-center gap-2 text-sm">
                        <span className="sf-muted">{t("deleteQuoteConfirm")}</span>
                        <button
                          type="button"
                          className="rounded-full px-2.5 py-1 font-semibold text-destructive hover:bg-destructive/10"
                          onClick={() => {
                            removeQuote(book.id, quote);
                            setConfirmQuoteId(null);
                          }}
                        >
                          {t("delete")}
                        </button>
                        <button type="button" className="rounded-full px-2.5 py-1 hover:bg-control" onClick={() => setConfirmQuoteId(null)}>
                          {t("cancel")}
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          className="sf-icon-button h-8 w-8"
                          aria-label={t("editQuote")}
                          title={t("editQuote")}
                          onClick={() =>
                            setQuoteForm({ id: quote.id, bookId: book.id, text: quote.text, page: quote.page, notes: quote.notes })
                          }
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          className="sf-icon-button h-8 w-8"
                          aria-label={t("deleteQuote")}
                          title={t("deleteQuote")}
                          onClick={() => setConfirmQuoteId(quote.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Okuma: durum, tarihler, puan, favori */}
        <section aria-labelledby="panel-reading" className="space-y-4">
          <h3 id="panel-reading" className="font-display text-lg font-semibold text-ink">
            {t("reading")}
          </h3>

          {/* Telefonda üç durum tek satıra sığsın: eşit genişlikte, kaydırmasız */}
          <div className="sf-segmented flex w-full flex-nowrap sm:inline-flex sm:w-auto sm:flex-wrap" role="group" aria-label={t("status")}>
            {STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={draft.status === status}
                onClick={() => changeStatus(status)}
                className="sf-segmented-item min-w-0 flex-1 justify-center whitespace-nowrap px-1.5 text-[13px] sm:flex-none sm:px-3.5 sm:text-sm"
              >
                {statusT(status)}
              </button>
            ))}
          </div>

          {draft.status !== "wantToRead" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sf-field">
                <label htmlFor="panel-start" className="sf-label">
                  {t("startDate")}
                  {draft.status === "completed" && (
                    <span className="normal-case tracking-normal text-ink/40"> ({t("optional")})</span>
                  )}
                </label>
                <input
                  id="panel-start"
                  type="date"
                  max={draft.status === "completed" && draft.endDate ? draft.endDate : todayKey()}
                  value={draft.startDate}
                  onChange={(event) => set("startDate", event.target.value)}
                  className="sf-input"
                />
              </div>
              {draft.status === "completed" && (
                <div className="sf-field">
                  <label htmlFor="panel-end" className="sf-label">
                    {t("endDate")}
                  </label>
                  <input
                    id="panel-end"
                    type="date"
                    required
                    min={draft.startDate || undefined}
                    max={todayKey()}
                    value={draft.endDate}
                    onChange={(event) => set("endDate", event.target.value)}
                    className="sf-input"
                  />
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            {draft.status === "completed" && (
              <div className="flex items-center gap-3">
                <span className="sf-label !mb-0">{t("rating")}</span>
                <StarRating size="md" value={draft.rating} onChange={(rating) => set("rating", rating)} />
              </div>
            )}
            <button
              type="button"
              aria-pressed={draft.isFavorite}
              onClick={() => set("isFavorite", !draft.isFavorite)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                draft.isFavorite
                  ? "border-[var(--sf-burgundy)] bg-[rgba(90,33,52,0.08)] font-semibold text-accent-ink"
                  : "border-[var(--sf-edge)] text-ink/70 hover:bg-control"
              )}
            >
              <Heart className={cn("h-4 w-4", draft.isFavorite && "fill-current")} />
              {draft.isFavorite ? t("favorite") : t("addFavorite")}
            </button>
          </div>
        </section>

        {/* Kitap bilgileri ve not */}
        <section aria-labelledby="panel-details" className="space-y-4">
          <h3 id="panel-details" className="font-display text-lg font-semibold text-ink">
            {t("details")}
          </h3>
          <div className="sf-field">
            <label htmlFor="panel-title" className="sf-label">
              {t("title")}
            </label>
            <input id="panel-title" value={draft.title} onChange={(e) => set("title", e.target.value)} className="sf-input" />
          </div>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_7rem]">
            <div className="sf-field">
              <label htmlFor="panel-author" className="sf-label">
                {t("author")}
              </label>
              <input id="panel-author" value={draft.author} onChange={(e) => set("author", e.target.value)} className="sf-input" />
            </div>
            <div className="sf-field">
              <label htmlFor="panel-pages" className="sf-label">
                {t("pages")}
              </label>
              <input
                id="panel-pages"
                type="number"
                min={0}
                inputMode="numeric"
                value={draft.pages}
                onChange={(e) => set("pages", e.target.value.replace(/\D/g, ""))}
                className="sf-input"
              />
            </div>
          </div>
          <div className="sf-field">
            <label htmlFor="panel-notes" className="sf-label">
              {t("notes")} <span className="normal-case tracking-normal text-ink/40">({t("optional")})</span>
            </label>
            <textarea
              id="panel-notes"
              rows={3}
              value={draft.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder={t("notesPlaceholder")}
              className="sf-textarea"
            />
          </div>
        </section>

        {/* Silme */}
        <section className="border-t border-hairline pt-6">
          {confirmDelete ? (
            <div className="space-y-3">
              <p className="text-sm text-ink">{t("deleteConfirm", { title: book.title })}</p>
              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setConfirmDelete(false)}>
                  {t("cancel")}
                </Button>
                <button
                  type="button"
                  onClick={remove}
                  className="inline-flex items-center rounded-full bg-destructive px-4 py-2 text-sm font-semibold text-[var(--sf-cream)] hover:opacity-90"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  {t("deleteBook")}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-2 text-sm font-medium text-destructive hover:underline"
            >
              <Trash2 className="h-4 w-4" />
              {t("deleteBook")}
            </button>
          )}
        </section>
      </div>

      {/* Kaydet: yalnızca kaydedilmemiş değişiklik (ya da hata / "Kaydedildi") varken
          görünür. Hep duran soluk bir düğme bozuk/takılı gibi algılanıyordu. */}
      {(dirty || error || savedNote) && (
      <div className="flex items-center justify-between gap-3 border-t border-hairline bg-[var(--sf-ivory)] px-4 py-4 sm:px-6 animate-in fade-in-0 slide-in-from-bottom-2">
        <p className="min-w-0 text-sm" role="status" aria-live="polite">
          {error ? (
            <span className="font-medium text-destructive">{error}</span>
          ) : savedNote ? (
            <span className="sf-muted">{t("saved")}</span>
          ) : dirty ? (
            <span className="sf-muted">{t("unsaved")}</span>
          ) : null}
        </p>
        <div className="flex shrink-0 gap-3">
          {dirty && (
            <Button
              variant="outline"
              onClick={() => {
                setDraft(initial);
                setError(null);
              }}
            >
              {t("reset")}
            </Button>
          )}
          {dirty && (
            <Button onClick={() => void save()} disabled={saving}>
              {saving ? t("saving") : t("save")}
            </Button>
          )}
        </div>
      </div>
      )}
    </>
  );
}
