'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Heart,
  Quote as QuoteIcon,
  Plus,
  X,
} from 'lucide-react';

import { formatDate } from "@/lib/format";
import { useAddQuote, useBooks, useUpdateBook } from '@/lib/booksQueries';
import type { Quote } from '@shelfie/types';
import { Button } from '@/components/ui/button';
import { BookCard } from '@/components/books/BookCard';
import { BOOK_STATUS_TONE, getBookStatus } from '@/lib/bookStatus';
import {
  EmptyState,
  GlassCard,
  PageLoading,
  SectionHeader,
  StatCard,
} from '@/components/ui/glass';

type QuoteWithBook = Quote & { bookTitle?: string; bookAuthor?: string };

/* Yapıştırılmış kâğıt görünümü: her alıntının eğimi, kayması ve bandı kimliğinden
   türetilir; sayfa yenilense de aynı kalır. */
const TAPE_PLACES = ['top', 'top', 'left', 'right', 'none'] as const;
const TAPE_COLORS = [
  'rgba(201, 170, 128, 0.55)', // kraft
  'rgba(201, 170, 128, 0.55)',
  'rgba(190, 138, 155, 0.45)', // soluk pembe
  'rgba(90, 33, 52, 0.28)', // bordo
];

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function paperLook(id: string) {
  const h = hashString(id);
  const tilt = ((h % 201) / 100 - 1).toFixed(2); // -1.00° … +1.00°
  const shift = ((h >>> 8) % 9) - 4; // -4 … +4 px
  const place = TAPE_PLACES[(h >>> 12) % TAPE_PLACES.length];
  const color = TAPE_COLORS[(h >>> 16) % TAPE_COLORS.length];
  const tapeTilt = ((h >>> 20) % 7) - 3; // -3° … +3°
  return {
    tape: place === 'none' ? undefined : place,
    style: {
      '--paper-tilt': `${tilt}deg`,
      '--paper-shift': `${shift}px`,
      '--paper-tape': color,
      '--tape-tilt': `${tapeTilt}deg`,
    } as CSSProperties,
  };
}

/** Alıntılar kademeli gösterilir: önce bu kadar, sonra her tıkta bir o kadar daha. */
const QUOTES_PAGE_SIZE = 12;


export function TreasuresPage() {
  const t = useTranslations('treasures');
  const locale = useLocale();
  const statusT = useTranslations('book.status');
  const { books, isLoading } = useBooks();
  const updateBook = useUpdateBook();
  const addQuoteToBook = useAddQuote();

  const shelfRef = useRef<HTMLDivElement>(null);
  const quotesRef = useRef<HTMLDivElement>(null);
  const quoteTextRef = useRef<HTMLTextAreaElement>(null);

  const [showQuoteForm, setShowQuoteForm] = useState(false);
  const [selectedBookId, setSelectedBookId] = useState('');
  const [quoteText, setQuoteText] = useState('');
  const [quotePage, setQuotePage] = useState('');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [visibleQuoteCount, setVisibleQuoteCount] = useState(QUOTES_PAGE_SIZE);

  const favoriteBooks = useMemo(
    () => books.filter((book) => book.isFavorite),
    [books],
  );

  const selectableBooks = useMemo(
    () => [...books].sort((a, b) => a.title.localeCompare(b.title)),
    [books],
  );

  const selectedBook = useMemo(
    () => books.find((book) => book.id === selectedBookId) || null,
    [books, selectedBookId],
  );

  const allQuotes = useMemo<QuoteWithBook[]>(() => {
    return books
      .filter((book) => book.quotes && book.quotes.length > 0)
      .flatMap((book) =>
        book.quotes!.map((quote) => ({
          ...quote,
          bookTitle: book.title,
          bookAuthor: book.author,
        })),
      )
      .sort(
        (a, b) =>
          new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime(),
      );
  }, [books]);

  const visibleQuotes = useMemo(
    () => allQuotes.slice(0, visibleQuoteCount),
    [allQuotes, visibleQuoteCount],
  );
  const remainingQuoteCount = Math.max(allQuotes.length - visibleQuoteCount, 0);

  const showLessQuotes = () => {
    setVisibleQuoteCount(QUOTES_PAGE_SIZE);
    quotesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const quotedBooksCount = useMemo(
    () => books.filter((book) => book.quotes && book.quotes.length > 0).length,
    [books],
  );

  const openQuoteForm = useCallback((bookId?: string) => {
    setSelectedBookId(bookId || '');
    setShowQuoteForm(true);
  }, []);

  const closeQuoteForm = useCallback(() => {
    setShowQuoteForm(false);
    setSelectedBookId('');
    setQuoteText('');
    setQuotePage('');
    setQuoteNotes('');
    setSaveError(null);
  }, []);

  useEffect(() => {
    if (!showQuoteForm) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeQuoteForm();
    };

    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    if (selectedBookId) {
      quoteTextRef.current?.focus();
    }

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [showQuoteForm, selectedBookId, closeQuoteForm]);

  useEffect(() => {
    if (!justAddedId) return;
    const timeout = window.setTimeout(() => setJustAddedId(null), 4000);
    return () => window.clearTimeout(timeout);
  }, [justAddedId]);

  const scrollShelf = (direction: 'left' | 'right') => {
    const node = shelfRef.current;
    if (!node) return;
    node.scrollBy({
      left: direction === 'left' ? -312 : 312,
      behavior: 'smooth',
    });
  };

  // İyimser güncelleme: kalp hemen değişir, istek başarısız olursa geri alınır.
  const toggleFavorite = (bookId: string, currentFavorite: boolean) =>
    updateBook.mutate({ bookId, updates: { isFavorite: !currentFavorite } });

  const addQuote = async () => {
    if (!selectedBook || !quoteText.trim()) return;

    const parsedPage = Number.parseInt(quotePage, 10);
    const trimmedNotes = quoteNotes.trim();

    setIsSaving(true);
    setSaveError(null);
    try {
      // mutateAsync: istek başarısız olursa hata fırlatır, catch'e düşer.
      const quote = await addQuoteToBook.mutateAsync({
        bookId: selectedBook.id,
        quote: {
          text: quoteText.trim(),
          page: Number.isNaN(parsedPage) ? undefined : parsedPage,
          notes: trimmedNotes || undefined,
        },
      });
      closeQuoteForm();
      setJustAddedId(quote.id);
      window.setTimeout(() => {
        quotesRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 60);
    } catch (error) {
      console.error('Error adding quote:', error);
      setSaveError(t('modal.saveError'));
    } finally {
      setIsSaving(false);
    }
  };

  // Sadece ilk yüklemede tam sayfa loader; kayıt sırasında modal açık kalsın.
  if (isLoading) {
    return <PageLoading label={t('loading')} />;
  }

  const summaryCards = [
    { title: t('stats.favorites'), value: favoriteBooks.length },
    { title: t('stats.quotes'), value: allQuotes.length },
    { title: t('stats.quotedBooks'), value: quotedBooksCount },
  ];

  return (
    <div className="sf-page">
      <div className="sf-container">
        {/* Sayfa başlığı */}
        <header className="sf-page-header">
          <div>
            <h1 className="sf-title-page">{t('title')}</h1>
            <p className="sf-page-header-sub">{t('subtitle')}</p>
          </div>
        </header>

        {/* Özet istatistikler */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {summaryCards.map((card) => (
            <StatCard
              key={card.title}
              label={card.title}
              value={card.value}
            />
          ))}
        </div>

        {/* Favori rafı — cam kutusuz; kartlar koyu cam kalır */}
        <section className="min-w-0">
          <SectionHeader
            title={t('favorites.title')}
            description={t('favorites.hint')}
            action={
              <div className="flex items-center gap-3">
                <span className="sf-pill">
                  {t('favorites.count', { count: favoriteBooks.length })}
                </span>
                {favoriteBooks.length > 2 && (
                  <div className="hidden gap-2 md:flex">
                    <button
                      type="button"
                      onClick={() => scrollShelf('left')}
                      aria-label={t('favorites.scrollLeft')}
                      className="sf-icon-button"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollShelf('right')}
                      aria-label={t('favorites.scrollRight')}
                      className="sf-icon-button"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            }
          />

          <div>
            {favoriteBooks.length === 0 ? (
              <GlassCard className="p-0">
                <EmptyState
                  icon={Heart}
                  title={t('favorites.emptyTitle')}
                  description={t('favorites.emptyBody')}
                />
              </GlassCard>
            ) : (
              <div
                ref={shelfRef}
                className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 [scrollbar-color:rgba(255,255,255,0.3)_transparent] [scrollbar-width:thin]"
              >
                {favoriteBooks.map((book) => (
                  <BookCard
                    key={book.id}
                    title={book.title}
                    author={book.author}
                    coverUrl={book.coverUrl}
                    rating={book.rating}
                    status={{
                      label: statusT(getBookStatus(book)),
                      tone: BOOK_STATUS_TONE[getBookStatus(book)],
                    }}
                    onClick={() => openQuoteForm(book.id)}
                    action={
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          toggleFavorite(book.id, book.isFavorite || false);
                        }}
                        title={t('favorites.remove')}
                        aria-label={t('favorites.remove')}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white/70 backdrop-blur-md transition-colors hover:bg-black/70 hover:text-white"
                      >
                        <Heart className="h-3.5 w-3.5 fill-current" />
                      </button>
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Alıntılar */}
        {/* Cam kutu yok: fildişi yapraklar doğrudan sayfa zemininde durur.
            Sayaç yok: üstteki Saved quotes kartı zaten gösteriyor. */}
        <section ref={quotesRef} className="min-w-0 scroll-mt-6">
          <SectionHeader
            title={t('quotes.title')}
            description={t('quotes.hint')}
            action={
              <div className="flex items-center gap-4">
                <Button
                  onClick={() => openQuoteForm()}
                  size="sm"
                  disabled={books.length === 0}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  {t('quotes.addQuote')}
                </Button>
              </div>
            }
          />

          <div>
            {allQuotes.length === 0 ? (
              // Dış kutu olmadığı için boş durum kendi cam zeminiyle gelir
              <GlassCard className="p-0">
                <EmptyState
                  icon={QuoteIcon}
                  title={t('quotes.emptyTitle')}
                  description={
                    books.length === 0 ? t('modal.noBooks') : t('quotes.emptyBody')
                  }
                />
              </GlassCard>
            ) : (
              <div className="gap-6 px-1 pt-1 [column-fill:balance] sm:columns-2">
                {visibleQuotes.map((quote) => {
                  const addedAt = formatDate(quote.dateAdded, locale);
                  const isNew = quote.id === justAddedId;
                  const look = paperLook(quote.id);

                  return (
                    <figure
                      key={quote.id}
                      data-new={isNew}
                      data-tape={look.tape}
                      style={look.style}
                      className="sf-paper mb-7 mt-3 inline-block w-full break-inside-avoid"
                    >
                      <span aria-hidden className="sf-paper-mark">
                        &ldquo;
                      </span>

                      <blockquote className="whitespace-pre-line break-words">
                        {quote.text}
                      </blockquote>

                      {quote.notes && (
                        <p className="sf-paper-pencil">
                          {t('quotes.note')}: {quote.notes}
                        </p>
                      )}

                      <figcaption className="sf-paper-caption mt-7">
                        <p className="truncate">
                          <span className="sf-paper-caption-title">
                            {quote.bookTitle}
                          </span>
                          {quote.bookAuthor ? (
                            <span className="sf-paper-caption-author">
                              {' · '}
                              {quote.bookAuthor}
                            </span>
                          ) : null}
                        </p>
                        {quote.page || addedAt ? (
                          <p className="sf-paper-meta flex h-7 items-center gap-2 truncate">
                            {quote.page ? (
                              <span className="shrink-0">
                                {t('quotes.page', { page: quote.page })}
                              </span>
                            ) : null}
                            {quote.page && addedAt ? <span>·</span> : null}
                            {addedAt ? (
                              <span
                                className="shrink-0"
                                title={t('modal.savedOn', { date: addedAt })}
                              >
                                {addedAt}
                              </span>
                            ) : null}
                          </p>
                        ) : null}
                      </figcaption>
                    </figure>
                  );
                })}
              </div>
            )}

            {allQuotes.length > QUOTES_PAGE_SIZE && (
              <div className="mt-2 flex justify-center">
                {remainingQuoteCount > 0 ? (
                  <Button
                    variant="outline"
                    onClick={() =>
                      setVisibleQuoteCount((count) => count + QUOTES_PAGE_SIZE)
                    }
                  >
                    <ChevronDown className="mr-2 h-4 w-4" />
                    {t('quotes.showMore', { count: remainingQuoteCount })}
                  </Button>
                ) : (
                  <Button variant="outline" onClick={showLessQuotes}>
                    <ChevronUp className="mr-2 h-4 w-4" />
                    {t('quotes.showLess')}
                  </Button>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Alıntı ekleme modalı */}
      {showQuoteForm && (
        <div
          className="sf-modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={closeQuoteForm}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="sf-modal max-w-lg"
          >
            <div className="sf-modal-header">
              <div>
                <h2 className="sf-title-section">{t('modal.title')}</h2>
                <p className="sf-muted mt-1">{t('modal.subtitle')}</p>
              </div>
              <button
                type="button"
                onClick={closeQuoteForm}
                aria-label={t('modal.close')}
                className="sf-icon-button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {books.length === 0 ? (
              <div className="sf-body px-6 py-10 text-center">
                {t('modal.noBooks')}
              </div>
            ) : (
              <div className="sf-modal-body">
                <div className="sf-field">
                  <label htmlFor="quote-book" className="sf-label">
                    {t('modal.bookLabel')}
                  </label>
                  <select
                    id="quote-book"
                    value={selectedBookId}
                    onChange={(event) => setSelectedBookId(event.target.value)}
                    className="sf-select"
                  >
                    <option value="" disabled>
                      {t('modal.bookPlaceholder')}
                    </option>
                    {selectableBooks.map((book) => (
                      <option key={book.id} value={book.id}>
                        {book.title} — {book.author}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sf-field">
                  <label htmlFor="quote-text" className="sf-label">
                    {t('modal.quoteLabel')}
                  </label>
                  <textarea
                    id="quote-text"
                    ref={quoteTextRef}
                    value={quoteText}
                    onChange={(event) => setQuoteText(event.target.value)}
                    rows={5}
                    placeholder={t('modal.quotePlaceholder')}
                    className="sf-textarea"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sf-field">
                    <label htmlFor="quote-page" className="sf-label">
                      {t('modal.pageLabel')}{' '}
                      <span className="normal-case tracking-normal text-ink/40">
                        ({t('modal.optional')})
                      </span>
                    </label>
                    <input
                      id="quote-page"
                      type="number"
                      min={1}
                      max={selectedBook?.pages || undefined}
                      value={quotePage}
                      onChange={(event) => setQuotePage(event.target.value)}
                      placeholder={t('modal.pagePlaceholder')}
                      className="sf-input"
                    />
                  </div>

                  <div className="sf-field">
                    <label htmlFor="quote-notes" className="sf-label">
                      {t('modal.notesLabel')}{' '}
                      <span className="normal-case tracking-normal text-ink/40">
                        ({t('modal.optional')})
                      </span>
                    </label>
                    <input
                      id="quote-notes"
                      value={quoteNotes}
                      onChange={(event) => setQuoteNotes(event.target.value)}
                      placeholder={t('modal.notesPlaceholder')}
                      className="sf-input"
                    />
                  </div>
                </div>
              </div>
            )}

            {saveError && (
              <div className="px-6 pb-2">
                <div className="sf-alert-error" role="alert">
                  {saveError}
                </div>
              </div>
            )}

            <div className="sf-modal-footer">
              <p className="sf-meta">
                {t('modal.savedOn', {
                  date: formatDate(new Date().toISOString(), locale) || '',
                })}
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                <Button variant="outline" onClick={closeQuoteForm}>
                  {t('modal.cancel')}
                </Button>
                <Button
                  onClick={addQuote}
                  disabled={!selectedBook || !quoteText.trim() || isSaving}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  {t('modal.save')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
