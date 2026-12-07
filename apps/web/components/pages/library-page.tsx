'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  Download,
  FileUp,
  Heart,
  Plus,
} from "lucide-react";
import { useTranslations, useLocale } from "next-intl";

import { formatDate } from "@/lib/format";
import type { Book } from "@shelfie/types";
import { useAddBook, useBooks, useUpdateBook } from "@/lib/booksQueries";
import { Button } from "@/components/ui/button";
import { AddBookModal } from "@/components/books/AddBookModal";
import { ImportCsvModal } from "@/components/books/ImportCsvModal";
import { WantToReadShelf } from "@/components/books/WantToReadShelf";
import { BookCover } from "@/components/books/BookCover";
import { StarRating } from "@/components/books/StarRating";
import { UndoToast } from "@/components/ui/undo-toast";
import { useBookPanel } from "@/components/books/BookPanel";
import { booksToCsv, downloadCsv } from "@/lib/exportCsv";
import {
  findCover,
  hasBookSearch,
  isTransientSearchError,
} from "@/lib/bookSearch";
import {
  EmptyState,
  GlassCard,
  InlineEmpty,
  PageLoading,
  SectionHeader,
} from "@/components/ui/glass";
import { isBookFinished } from "@/lib/bookStatus";

type ReadingFilter = "all" | "inProgress" | "completed";

const READING_FILTERS: ReadingFilter[] = ["all", "inProgress", "completed"];

/** Aksiyonlar bugünün tarihini yazar; input'larla aynı biçim. */
function today() {
  return new Date().toISOString().split("T")[0];
}


export function LibraryPage() {
  const t = useTranslations("library");
  const locale = useLocale();
  const errorT = useTranslations("errors.books");
  const navT = useTranslations("nav");
  const statusT = useTranslations("book.status");
  const { openBook } = useBookPanel();

  const { books, isLoading, error: fetchError } = useBooks();
  const addBook = useAddBook();
  const updateBook = useUpdateBook();
  // Son başarısız işlemin hata kodu (messages › errors.books).
  const error =
    fetchError ??
    (addBook.isError ? "addFailed" : updateBook.isError ? "updateFailed" : null);

  const [filter, setFilter] = useState<ReadingFilter>("all");
  const [showAddBookModal, setShowAddBookModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [coverCache, setCoverCache] = useState<Record<string, string>>({});
  const attemptedCovers = useRef<Set<string>>(new Set());
  // Arama kaynağı geçici olarak yanıt vermiyorsa bu oturumda kapak aramayı bırak.
  const coverLookupPaused = useRef(false);

  // Kapağı olmayan kitaplar için katalogda (yoksa Google Books'ta) bir kez kapak aranır.
  // Denenen kitaplar işaretlenir; başarısız aramalar döngüye girmesin.
  useEffect(() => {
    if (!hasBookSearch || coverLookupPaused.current) return;

    books.forEach((book) => {
      if (book.coverUrl || coverCache[book.id]) return;
      if (attemptedCovers.current.has(book.id)) return;

      attemptedCovers.current.add(book.id);
      void loadBookCover(book.title, book.author, book.id);
    });
  }, [books, coverCache]);

  const loadBookCover = async (
    title: string,
    author: string,
    bookId: string
  ) => {
    try {
      const coverUrl = await findCover(title, author);
      if (!coverUrl) return;

      setCoverCache((prev) =>
        prev[bookId] ? prev : { ...prev, [bookId]: coverUrl }
      );
      updateBook.mutate({ bookId, updates: { coverUrl } });
    } catch (fetchError) {
      // Kapak araması sayfanın çalışması için kritik değil: sessizce vazgeç.
      if (isTransientSearchError(fetchError)) {
        coverLookupPaused.current = true;
      }
      console.warn("Kapak bulunamadı:", fetchError);
    }
  };

  /** İstek listesi: henüz başlanmamış kitaplar. */
  const wantToRead = useMemo(
    () => books.filter((book) => book.wantToRead && !isBookFinished(book)),
    [books]
  );

  /** Okunanlar: başlanmış ya da bitirilmiş her şey. */
  const reading = useMemo(
    () => books.filter((book) => !(book.wantToRead && !isBookFinished(book))),
    [books]
  );

  const counts = useMemo(
    () => ({
      all: reading.length,
      inProgress: reading.filter((book) => !isBookFinished(book)).length,
      completed: reading.filter((book) => isBookFinished(book)).length,
    }),
    [reading]
  );

  const visibleReading = useMemo(() => {
    if (filter === "inProgress") return reading.filter((b) => !isBookFinished(b));
    if (filter === "completed") return reading.filter((b) => isBookFinished(b));
    return reading;
  }, [reading, filter]);

  /** Tabloda o an görünen kitapları (filtreye göre) CSV olarak indirir. */
  const exportReading = () => {
    const suffix = filter === "all" ? "" : `-${filter}`;
    downloadCsv(
      `myshelfie-reading${suffix}-${today()}.csv`,
      booksToCsv(visibleReading)
    );
  };

  /** İstek listesinden çıkarır ve okumaya başlama tarihini yazar. */
  const startReading = (bookId: string) =>
    updateBook.mutate({
      bookId,
      updates: { wantToRead: false, startDate: today() },
    });

  /** Son "okundu" işaretlemesi: 6 sn içinde geri alınabilir (yanlış tıklama). */
  const [finishUndo, setFinishUndo] = useState<{ title: string; undo: () => void } | null>(null);
  const dismissFinishUndo = useCallback(() => setFinishUndo(null), []);

  const markAsFinished = (book: Book) => {
    const previous = {
      isCompleted: book.isCompleted ?? false,
      endDate: book.endDate ?? null,
      dateRead: book.dateRead ?? null,
    };
    updateBook.mutate({
      bookId: book.id,
      updates: { isCompleted: true, endDate: today(), dateRead: today() },
    });
    setFinishUndo({
      title: book.title,
      undo: () => updateBook.mutate({ bookId: book.id, updates: previous as Partial<Book> }),
    });
  };

  const toggleFavorite = (bookId: string, currentFavorite: boolean) =>
    updateBook.mutate({ bookId, updates: { isFavorite: !currentFavorite } });

  const setRating = (bookId: string, rating: number | null) =>
    updateBook.mutate({ bookId, updates: { rating } });

  const handleAddBookSubmit = async (
    newBook: Omit<Book, "id" | "dateAdded">
  ) => {
    try {
      await addBook.mutateAsync(newBook);
      setShowAddBookModal(false);
    } catch (addError) {
      console.error("Kitap eklenirken hata oluştu:", addError);
    }
  };

  if (isLoading) {
    return <PageLoading label={navT("checkingSession")} />;
  }

  return (
    <div className="sf-page">
      <div className="sf-container">
        {/* 768–1023px: yan menü açıkken başlık ve iki düğme yan yana sığmıyor;
            bu aralıkta alt alta, lg ve üstünde yine tek satır */}
        <header className="sf-page-header md:flex-col md:items-start lg:flex-row lg:items-end">
          <div>
            <h1 className="sf-title-page">{t("title")}</h1>
            <p className="sf-page-header-sub">{t("subtitle")}</p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <Button
              onClick={() => setShowImportModal(true)}
              size="lg"
              variant="outline"
              title={t("importHint")}
            >
              <FileUp className="mr-2 h-4 w-4" />
              {t("import")}
            </Button>
            <Button onClick={() => setShowAddBookModal(true)} size="lg">
              <Plus className="mr-2 h-4 w-4" />
              {navT("addBook")}
            </Button>
          </div>
        </header>

        {error && (
          <div className="sf-alert-error">
            {errorT.has(error) ? errorT(error) : errorT("unknown")}
          </div>
        )}

        {/* Okumak İstediklerim rafı yalnızca listeye ilk kitap eklenince ortaya çıkar:
            rafın belirmesi, kullanıcının kendi kitaplığını kurmaya başladığını
            hissettirir. Boşken bölüm hiç yok; kitap, ekleme penceresinde durum
            "Want to Read" seçilerek eklenir. */}
        {wantToRead.length > 0 && (
        <WantToReadShelf
          title={t("wantToRead.title")}
          books={wantToRead}
          coverCache={coverCache}
          startLabel={t("wantToRead.start")}
          countLabel={t("bookCount", { count: wantToRead.length })}
          prevLabel={t("wantToRead.prev")}
          nextLabel={t("wantToRead.next")}
          onStart={startReading}
          onOpen={openBook}
        />
        )}

        {/* Okuduklarım — başlık dışarıda, tablo cam kartın içinde */}
        <section className="min-w-0">
          <SectionHeader
            className="md:flex-col md:items-start lg:flex-row lg:items-end"
            title={t("reading.title")}
            description={t("reading.hint")}
            action={
              <>
                <div className="sf-segmented" role="group">
                  {READING_FILTERS.map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFilter(key)}
                      aria-pressed={key === filter}
                      className="sf-segmented-item"
                    >
                      {t(`filters.${key}`)}
                      <span className="text-xs text-white/50">
                        {counts[key]}
                      </span>
                    </button>
                  ))}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={exportReading}
                  disabled={visibleReading.length === 0}
                  title={t("reading.exportHint")}
                >
                  <Download className="mr-1.5 h-4 w-4" />
                  {t("reading.export")}
                </Button>
              </>
            }
          />

          {/* Boş durumlar: kütüphane hiç boşsa tek kart + gerçek buton (başlangıç);
              okuma listesi ya da filtre sonucu boşsa kartsız tek satır (bilgi). */}
          {books.length === 0 ? (
            <GlassCard>
              <EmptyState
                icon={BookOpen}
                title={t("startTitle")}
                description={t("emptyBody")}
                action={
                  <Button onClick={() => setShowAddBookModal(true)} size="lg">
                    <Plus className="mr-2 h-4 w-4" />
                    {t("emptyAction")}
                  </Button>
                }
              />
            </GlassCard>
          ) : reading.length === 0 ? (
            <InlineEmpty icon={BookOpen} text={t("reading.emptyHint")} />
          ) : visibleReading.length === 0 ? (
            <InlineEmpty icon={BookOpen} text={t("emptyFiltered")} />
          ) : (
            <GlassCard>
              <div className="space-y-3">
                <div className="hidden items-center gap-4 px-4 pb-2 lg:grid lg:grid-cols-[auto_minmax(0,1.5fr)_minmax(0,0.7fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_10.5rem_auto]">
                  <div className="sf-label">{t("columns.cover")}</div>
                  <div className="sf-label">{t("columns.title")}</div>
                  <div className="sf-label">{t("columns.pages")}</div>
                  <div className="sf-label">{t("columns.startDate")}</div>
                  <div className="sf-label">{t("columns.endDate")}</div>
                  <div className="sf-label">{t("columns.status")}</div>
                  <div className="sf-label text-right">
                    {t("columns.favorite")}
                  </div>
                </div>

                {visibleReading.map((book) => {
                  const coverUrl = book.coverUrl || coverCache[book.id];

                  return (
                    <div
                      key={book.id}
                      className="grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 border-b border-hairline px-4 py-4 transition-colors last:border-b-0 hover:bg-control lg:gap-4 lg:grid-cols-[auto_minmax(0,1.5fr)_minmax(0,0.7fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_10.5rem_auto] lg:items-center"
                      onClick={(event) => {
                        // Satırdaki butonlar (yıldız, okundu, kalp) kendi işini yapar
                        if ((event.target as HTMLElement).closest("button, a, input")) return;
                        openBook(book.id);
                      }}
                    >
                      {/* Telefonda: üstte kapak + bilgiler (tüm satır), altta durum ve kalp
                          yan yana. Sayfa/tarih sütunları yalnızca lg ve üstünde
                          (768–1023px'te yan menüyle birlikte tabloya yer kalmıyor). */}
                      <div className="col-span-2 flex min-w-0 items-center gap-4 lg:col-span-1">
                        <BookCover
                          src={coverUrl}
                          alt={t("coverAlt", { title: book.title })}
                          size="sm"
                        />

                        <div className="min-w-0 lg:hidden">
                          <button
                            type="button"
                            onClick={() => openBook(book.id)}
                            className="block max-w-full truncate text-left text-base font-semibold text-ink"
                          >
                            {book.title}
                          </button>
                          <p className="sf-body truncate">{book.author}</p>
                          <p className="sf-meta truncate">
                            {book.pages} {t("columns.pages")} ·{" "}
                            {(formatDate(book.startDate, locale) ?? "-")}                          </p>
                          {isBookFinished(book) && (
                            <StarRating
                              className="-ml-0.5 mt-1"
                              value={book.rating}
                              onChange={(next) => setRating(book.id, next)}
                            />
                          )}
                        </div>
                      </div>

                      <div className="hidden min-w-0 lg:block">
                        <button
                          type="button"
                          onClick={() => openBook(book.id)}
                          className="block max-w-full truncate text-left text-base font-semibold text-ink hover:underline"
                        >
                          {book.title}
                        </button>
                        <p className="sf-body truncate">{book.author}</p>
                        {/* Puan yalnızca okunmuş kitaplarda; kalp (favori) ayrı sütunda */}
                        {isBookFinished(book) && (
                          <StarRating
                            className="-ml-0.5 mt-1"
                            value={book.rating}
                            onChange={(next) => setRating(book.id, next)}
                          />
                        )}
                      </div>

                      <div className="sf-muted hidden lg:block">{book.pages}</div>

                      <div className="sf-muted hidden lg:block">{(formatDate(book.startDate, locale) ?? "-")}</div>

                      <div className="sf-muted hidden lg:block">
                        {isBookFinished(book)
                          ? (formatDate(book.endDate || book.dateRead, locale) ?? "-")
                          : "-"}
                      </div>

                      {/* Durum sütunu sabit genişlikte (10.5rem): rozet ve buton aynı
                          genişlikte, satırlar arasında sütunlar kaymaz */}
                      <div className="flex max-w-[16rem] items-center lg:max-w-none">
                        {isBookFinished(book) ? (
                          <span className="sf-chip-success w-full justify-center py-1.5">
                            <span className="h-2 w-2 rounded-full bg-current" />
                            {statusT("completed")}
                          </span>
                        ) : (
                          <Button
                            size="xs"
                            variant="outline"
                            className="w-full"
                            onClick={() => markAsFinished(book)}
                          >
                            <Check className="mr-1.5 h-3.5 w-3.5" />
                            {t("reading.finish")}
                          </Button>
                        )}
                      </div>

                      <div className="flex items-center justify-end">
                        <button
                          onClick={() =>
                            toggleFavorite(book.id, book.isFavorite || false)
                          }
                          className="sf-icon-button h-10 w-10"
                          title={t("columns.favorite")}
                          aria-label={t("columns.favorite")}
                          aria-pressed={Boolean(book.isFavorite)}
                        >
                          <Heart
                            className={`h-4 w-4 ${
                              book.isFavorite ? "fill-current text-accent-ink" : ""
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </GlassCard>
          )}
        </section>
      </div>

      {finishUndo && (
        <UndoToast
          message={t("reading.finished", { title: finishUndo.title })}
          undoLabel={t("reading.undo")}
          onUndo={finishUndo.undo}
          onDismiss={dismissFinishUndo}
        />
      )}

      {showImportModal && (
        <ImportCsvModal
          isOpen={showImportModal}
          onClose={() => setShowImportModal(false)}
          existingBooks={books}
        />
      )}

      {showAddBookModal && (
        <AddBookModal
          isOpen={showAddBookModal}
          onClose={() => setShowAddBookModal(false)}
          onAddBook={handleAddBookSubmit}
        />
      )}
    </div>
  );
}
