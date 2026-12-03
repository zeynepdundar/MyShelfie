"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import type { Book } from "@shelfie/types";
import { Button } from "@/components/ui/button";
import { useAddQuote, useUpdateQuote } from "@/lib/booksQueries";
import { formatDate } from "@/lib/format";

/** Düzenlenen alıntının ilk değerleri. */
export interface QuoteDraft {
  id: string;
  bookId: string;
  text: string;
  page?: number | null;
  notes?: string | null;
}

interface QuoteFormProps {
  /** Kitap seçilebilir listesi; `fixedBookId` verilmişse seçim gösterilmez. */
  books: Book[];
  /** Panelden açıldığında kitap sabittir (alıntı başka kitaba taşınamaz). */
  fixedBookId?: string;
  /** İlk seçili kitap (Hazinem'de bir favoriden açıldığında). */
  initialBookId?: string;
  /** Verilirse form alıntıyı düzenler; yoksa yeni alıntı ekler. */
  editing?: QuoteDraft | null;
  onCancel: () => void;
  /** Kayıttan sonra; eklenen ya da düzenlenen alıntının kimliği. */
  onSaved: (quoteId: string, mode: "added" | "updated") => void;
  /** Modal mı (alt bilgi + çerçeve) yoksa panelin içinde mi gösteriliyor. */
  variant?: "modal" | "inline";
}

/**
 * Alıntı ekleme/düzenleme formu. Hazinem'deki pencere ve kitap paneli aynı
 * formu kullanır: alanlar, doğrulama ve kayıt tek yerde.
 */
export function QuoteForm({
  books,
  fixedBookId,
  initialBookId,
  editing,
  onCancel,
  onSaved,
  variant = "modal",
}: QuoteFormProps) {
  const t = useTranslations("treasures.modal");
  const locale = useLocale();
  const addQuote = useAddQuote();
  const updateQuote = useUpdateQuote();
  const textRef = useRef<HTMLTextAreaElement>(null);

  const [bookId, setBookId] = useState(editing?.bookId ?? fixedBookId ?? initialBookId ?? "");
  const [text, setText] = useState(editing?.text ?? "");
  const [page, setPage] = useState(editing?.page ? String(editing.page) : "");
  const [notes, setNotes] = useState(editing?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectable = useMemo(() => [...books].sort((a, b) => a.title.localeCompare(b.title)), [books]);
  const book = books.find((b) => b.id === bookId) ?? null;
  const showBookSelect = !fixedBookId;

  // Kitap belliyse doğrudan metne odaklan
  useEffect(() => {
    if (bookId) textRef.current?.focus();
  }, [bookId]);

  const save = async () => {
    if (!book || !text.trim()) return;
    const parsedPage = Number.parseInt(page, 10);
    const trimmedNotes = notes.trim();
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        // Boşaltılan sayfa/not alanı null gönderilir, sunucuda temizlenir.
        await updateQuote.mutateAsync({
          bookId: book.id,
          quoteId: editing.id,
          updates: {
            text: text.trim(),
            page: Number.isNaN(parsedPage) ? null : parsedPage,
            notes: trimmedNotes || null,
          },
        });
        onSaved(editing.id, "updated");
      } else {
        const quote = await addQuote.mutateAsync({
          bookId: book.id,
          quote: {
            text: text.trim(),
            page: Number.isNaN(parsedPage) ? undefined : parsedPage,
            notes: trimmedNotes || undefined,
          },
        });
        onSaved(quote.id, "added");
      }
    } catch (reason) {
      console.error("[quotes] save", reason);
      setError(t("saveError"));
      setSaving(false);
    }
  };

  const inline = variant === "inline";

  return (
    <div>
      <div className={inline ? "space-y-4" : "sf-modal-body"}>
        {showBookSelect && (
          <div className="sf-field">
            <label htmlFor="quote-book" className="sf-label">
              {t("bookLabel")}
            </label>
            <select
              id="quote-book"
              value={bookId}
              onChange={(event) => setBookId(event.target.value)}
              className="sf-select disabled:opacity-70"
              /* Alıntı başka kitaba taşınamaz (API desteklemiyor) */
              disabled={Boolean(editing)}
            >
              <option value="" disabled>
                {t("bookPlaceholder")}
              </option>
              {selectable.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title} — {b.author}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="sf-field">
          <label htmlFor="quote-text" className="sf-label">
            {t("quoteLabel")}
          </label>
          <textarea
            id="quote-text"
            ref={textRef}
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={inline ? 4 : 5}
            placeholder={t("quotePlaceholder")}
            className="sf-textarea"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sf-field">
            <label htmlFor="quote-page" className="sf-label">
              {t("pageLabel")}{" "}
              <span className="normal-case tracking-normal text-ink/40">({t("optional")})</span>
            </label>
            <input
              id="quote-page"
              type="number"
              min={1}
              max={book?.pages || undefined}
              value={page}
              onChange={(event) => setPage(event.target.value)}
              placeholder={t("pagePlaceholder")}
              className="sf-input"
            />
          </div>
          <div className="sf-field">
            <label htmlFor="quote-notes" className="sf-label">
              {t("notesLabel")}{" "}
              <span className="normal-case tracking-normal text-ink/40">({t("optional")})</span>
            </label>
            <input
              id="quote-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder={t("notesPlaceholder")}
              className="sf-input"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className={inline ? "pt-3" : "px-6 pb-2"}>
          <div className="sf-alert-error" role="alert">
            {error}
          </div>
        </div>
      )}

      <div className={inline ? "mt-4 flex justify-end gap-3" : "sf-modal-footer"}>
        {!inline && (
          <p className="sf-meta">
            {!editing && t("savedOn", { date: formatDate(new Date().toISOString(), locale) || "" })}
          </p>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onCancel}>
            {t("cancel")}
          </Button>
          <Button onClick={() => void save()} disabled={!book || !text.trim() || saving}>
            {!editing && <Plus className="mr-2 h-4 w-4" />}
            {editing ? t("update") : t("save")}
          </Button>
        </div>
      </div>
    </div>
  );
}
