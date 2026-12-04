"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ChevronLeft, ChevronRight, Download } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { ReadingGoal } from "@shelfie/types";

import { BookTree } from "@/components/recap/BookTree";
import { Button } from "@/components/ui/button";
import { PageLoading } from "@/components/ui/glass";
import { apiFetch } from "@/lib/api";
import { useBooks } from "@/lib/booksQueries";
import { buildRecap, type Recap, type RecapQuote } from "@/lib/recap";

/* ============================================================================
   Yıl özeti: iki paylaşılabilir kart (Raf, Alıntı + gelecek yıl hedefi).
   Kartlar 540×960 çizilir, 2× ölçekle 1080×1920 PNG olarak indirilir
   (Instagram hikâyesi boyutu). Görsel tarayıcıda üretilir; veri cihazdan çıkmaz.
   ========================================================================== */

const CARD_W = 540;
const CARD_H = 960;

const SPINE_COLORS = [
  { bg: "#2d3a5c", fg: "#f1e6cf" },
  { bg: "#e6bb61", fg: "#3b1a24" },
  { bg: "#3e5a44", fg: "#f1e6cf" },
  { bg: "#8a6a2f", fg: "#fef9f4" },
  { bg: "#be8a9b", fg: "#3b1a24" },
  { bg: "#fef9f4", fg: "#5a2134" },
  { bg: "#6f8fb0", fg: "#fef9f4" },
  { bg: "#2b1e1a", fg: "#e6bb61" },
];

const hash = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const display: CSSProperties = { fontFamily: "var(--font-display)" };
const hand: CSSProperties = { fontFamily: "var(--font-hand)" };

function Brand({ dark }: { dark?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <BookTree className="h-[30px] w-[30px]" simple />
      <span style={{ ...display, fontStyle: "italic", fontSize: 18, color: dark ? "#fef9f4" : "#5a2134" }}>MyShelfie</span>
    </div>
  );
}

function ShelfCard({ recap, t, locale }: { recap: Recap; t: ReturnType<typeof useTranslations>; locale: string }) {
  // Rafa en fazla 9 kitap sığar; fazlası "+N" olarak yazılır
  const shown = recap.books.slice(-9);
  const extra = recap.books.length - shown.length;
  return (
    <div
      style={{
        width: CARD_W,
        height: CARD_H,
        boxSizing: "border-box",
        background: "#5a2134",
        color: "#fef9f4",
        fontFamily: "var(--font-sans)",
        display: "flex",
        flexDirection: "column",
        padding: "56px 44px 40px",
        overflow: "hidden",
      }}
    >
      <Brand dark />
      <p style={{ margin: "64px 0 0", fontSize: 13, fontWeight: 600, letterSpacing: "0.22em", textTransform: "uppercase", color: "#e6bb61" }}>
        {t("card.eyebrow", { year: recap.year })}
      </p>
      <h2 style={{ ...display, margin: "14px 0 0", fontWeight: 600, fontSize: 96, lineHeight: 0.95, letterSpacing: "-0.02em" }}>
        {t("card.books", { count: recap.books.length })}
      </h2>
      <p style={{ ...display, margin: "14px 0 0", fontStyle: "italic", fontSize: 26, color: "rgba(254,249,244,0.82)" }}>
        {t("card.pages", { pages: recap.pages.toLocaleString(locale) })}
      </p>

      <div style={{ marginTop: "auto" }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 6, padding: "0 14px" }}>
          {shown.map((book) => {
            const h = hash(book.id);
            const color = SPINE_COLORS[h % SPINE_COLORS.length];
            const height = 150 + ((h >>> 4) % 50) + Math.min(book.pages, 800) / 40;
            const width = 30 + ((h >>> 9) % 14) + Math.min(book.pages, 900) / 60;
            return (
              <div
                key={book.id}
                style={{
                  width,
                  height: Math.min(height, 210),
                  background: color.bg,
                  borderRadius: "3px 3px 1px 1px",
                  boxShadow: "inset -3px 0 0 rgba(0,0,0,0.18), inset 2px 0 0 rgba(255,255,255,0.12)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden",
                }}
              >
                <span
                  style={{
                    ...display,
                    writingMode: "vertical-rl",
                    transform: "rotate(180deg)",
                    fontSize: 11,
                    color: color.fg,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    maxHeight: "88%",
                  }}
                >
                  {book.title}
                </span>
              </div>
            );
          })}
          {extra > 0 && (
            <span style={{ ...display, fontSize: 22, color: "#e6bb61", paddingBottom: 10, paddingLeft: 4 }}>+{extra}</span>
          )}
        </div>
        <div style={{ height: 14, background: "linear-gradient(180deg,#b8875a 0%,#8a5d38 55%,#6b4528 100%)", borderRadius: 2, boxShadow: "0 10px 18px rgba(0,0,0,0.35)" }} />
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, marginTop: 40 }}>
        {recap.favorite && (
          <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
            <span style={{ fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", color: "rgba(254,249,244,0.6)" }}>{t("card.favorite")}</span>
            <span style={{ ...display, fontSize: 18, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{recap.favorite.title}</span>
          </div>
        )}
        {recap.quoteCount > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 4, textAlign: "right", marginLeft: "auto" }}>
            <span style={{ fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", color: "rgba(254,249,244,0.6)" }}>{t("card.quotes")}</span>
            <span style={{ ...display, fontSize: 18 }}>{t("card.quoteCount", { count: recap.quoteCount })}</span>
          </div>
        )}
      </div>
      <p style={{ margin: "34px 0 0", textAlign: "center", fontSize: 13, letterSpacing: "0.08em", color: "#e6bb61" }}>@myshelfie.space</p>
    </div>
  );
}

/** Kartta 6 satırdan uzun alıntı "…" ile kesilir. */
const LONG_QUOTE = 200;

function QuoteCard({
  recap,
  quote,
  nextGoal,
  t,
  locale,
}: {
  recap: Recap;
  quote: RecapQuote | null;
  nextGoal: number | null;
  t: ReturnType<typeof useTranslations>;
  locale: string;
}) {
  return (
    <div
      style={{
        width: CARD_W,
        height: CARD_H,
        boxSizing: "border-box",
        background: "#fef9f4",
        color: "#2b1e1a",
        fontFamily: "var(--font-sans)",
        display: "flex",
        flexDirection: "column",
        padding: "56px 44px 40px",
        overflow: "hidden",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Brand />
        <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: "0.18em", color: "#8a6a2f" }}>{recap.year}</span>
      </div>

      <p style={{ margin: "44px 0 0", fontSize: 13, fontWeight: 600, letterSpacing: "0.22em", textTransform: "uppercase", color: "#8a6a2f" }}>
        {t("card.quoteEyebrow")}
      </p>
      <h2 style={{ ...display, margin: "12px 0 0", fontWeight: 600, fontSize: 40, lineHeight: 1.1, color: "#5a2134" }}>{t("card.quoteTitle")}</h2>

      {quote ? (
        <div style={{ position: "relative", margin: "40px 6px 0", transform: "rotate(-1.6deg)" }}>
          <div style={{ position: "absolute", top: -16, left: "50%", width: 120, height: 30, marginLeft: -60, background: "rgba(230,187,97,0.55)", transform: "rotate(3deg)" }} />
          <div
            style={{
              backgroundColor: "#fffcf7",
              backgroundImage: "repeating-linear-gradient(180deg, transparent 0, transparent 39px, #e9dfd2 39px, #e9dfd2 40px)",
              border: "1px solid #e9dfd2",
              boxShadow: "0 14px 30px rgba(90,33,52,0.14)",
              padding: "40px 30px 30px 62px",
              position: "relative",
            }}
          >
            <div style={{ position: "absolute", top: 0, bottom: 0, left: 44, width: 1, background: "rgba(190,138,155,0.7)" }} />
            <p
              style={{
                ...hand,
                margin: 0,
                fontSize: quote.text.length > 180 ? 21 : 27,
                lineHeight: "40px",
                color: "#5a2134",
                display: "-webkit-box",
                WebkitLineClamp: 6,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              “{quote.text}”
            </p>
            <div style={{ marginTop: 24, display: "flex", flexDirection: "column", gap: 2 }}>
              <span style={{ ...display, fontSize: 18, fontWeight: 600 }}>{quote.book.title}</span>
              <span style={{ fontSize: 14, color: "#6b5a52" }}>
                {quote.book.author}
                {quote.page ? ` · ${t("card.page", { page: quote.page })}` : ""}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <p style={{ ...display, margin: "40px 0 0", fontStyle: "italic", fontSize: 24, color: "#6b5a52" }}>{t("card.noQuote")}</p>
      )}

      <div style={{ marginTop: "auto", display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12, borderTop: "1px solid #e9dfd2", paddingTop: 24 }}>
        {[
          { value: recap.books.length, label: t("card.statBooks") },
          { value: recap.quoteCount, label: t("card.statQuotes") },
          { value: recap.pages.toLocaleString(locale), label: t("card.statPages") },
        ].map((stat) => (
          <div key={stat.label} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ ...display, fontSize: 34, fontWeight: 600, color: "#5a2134" }}>{stat.value}</span>
            <span style={{ fontSize: 13, color: "#6b5a52" }}>{stat.label}</span>
          </div>
        ))}
      </div>

      {nextGoal ? (
        <div style={{ marginTop: 22, background: "#5a2134", color: "#fef9f4", borderRadius: 16, padding: "16px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <span style={{ fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", color: "#e6bb61" }}>{t("card.goalEyebrow", { year: recap.year + 1 })}</span>
            <span style={{ ...display, fontSize: 22 }}>{t("card.books", { count: nextGoal })}</span>
          </div>
          <span style={{ ...display, fontStyle: "italic", fontSize: 15, color: "rgba(254,249,244,0.8)" }}>{t("card.goalAsk")}</span>
        </div>
      ) : null}

      <p style={{ margin: "22px 0 0", textAlign: "center", fontSize: 13, letterSpacing: "0.08em", color: "#5a2134" }}>@myshelfie.space</p>
    </div>
  );
}

/** Ay adları (dar ve uzun) kullanıcının dilinde. */
function monthNames(locale: string, style: "narrow" | "long") {
  return Array.from({ length: 12 }, (_, i) => new Date(2026, i, 1).toLocaleDateString(locale, { month: style }));
}

function StatsCard({ recap, t, locale }: { recap: Recap; t: ReturnType<typeof useTranslations>; locale: string }) {
  const max = Math.max(...recap.months);
  const narrow = monthNames(locale, "narrow");
  const busiest = max > 0 ? monthNames(locale, "long")[recap.months.indexOf(max)] : null;
  const label: CSSProperties = { fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", color: "#8a6a2f" };
  const tile: CSSProperties = {
    background: "#fffcf7",
    border: "1px solid #e9dfd2",
    borderRadius: 18,
    padding: "18px 20px",
    display: "flex",
    flexDirection: "column",
    gap: 6,
    minWidth: 0,
  };
  const bookName: CSSProperties = { ...display, fontSize: 18, lineHeight: 1.2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };

  return (
    <div
      style={{
        width: CARD_W,
        height: CARD_H,
        boxSizing: "border-box",
        background: "#f6eee3",
        color: "#2b1e1a",
        fontFamily: "var(--font-sans)",
        display: "flex",
        flexDirection: "column",
        padding: "56px 44px 40px",
        overflow: "hidden",
      }}
    >
      <Brand />
      <h2 style={{ ...display, margin: "52px 0 0", fontWeight: 600, fontSize: 50, lineHeight: 1.02, color: "#5a2134" }}>
        {t("card.statsYear", { year: recap.year })}
        <br />
        <span style={{ fontWeight: 400, fontStyle: "italic" }}>{t("card.statsTitle")}</span>
      </h2>

      <div style={{ marginTop: 36, display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
        <div style={{ ...tile, background: "#5a2134", border: "none", color: "#fef9f4", padding: "20px 20px 18px" }}>
          <span style={{ ...display, fontSize: 52, fontWeight: 600, lineHeight: 1 }}>{recap.books.length}</span>
          <span style={{ fontSize: 13, color: "rgba(254,249,244,0.75)" }}>{t("card.statBooks")}</span>
        </div>
        <div style={{ ...tile, padding: "20px 20px 18px" }}>
          <span style={{ ...display, fontSize: 52, fontWeight: 600, lineHeight: 1, color: "#5a2134" }}>{recap.pages.toLocaleString(locale)}</span>
          <span style={{ fontSize: 13, color: "#6b5a52" }}>{t("card.statPages")}</span>
        </div>
        {recap.longest && (
          <div style={tile}>
            <span style={label}>{t("card.longest")}</span>
            <span style={bookName}>{recap.longest.title}</span>
            <span style={{ fontSize: 13, color: "#6b5a52" }}>{t("card.pageCount", { pages: recap.longest.pages.toLocaleString(locale) })}</span>
          </div>
        )}
        {recap.topRated && (
          <div style={tile}>
            <span style={label}>{t("card.topRated")}</span>
            <span style={bookName}>{recap.topRated.title}</span>
            <span style={{ fontSize: 13, color: "#8a6a2f", letterSpacing: "0.1em" }}>
              {"★".repeat(recap.topRated.rating ?? 0)}
              <span style={{ color: "#e9dfd2" }}>{"★".repeat(5 - (recap.topRated.rating ?? 0))}</span>
            </span>
          </div>
        )}
      </div>

      <div style={{ ...tile, marginTop: 14, padding: "20px 20px 16px", gap: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
          <span style={label}>{t("card.months")}</span>
          {busiest && (
            <span style={{ fontSize: 13, color: "#6b5a52" }}>
              {t("card.busiest")} <strong style={{ color: "#5a2134" }}>{busiest}</strong>
            </span>
          )}
        </div>
        <div style={{ marginTop: 16, height: 120, display: "flex", alignItems: "flex-end", gap: 8 }}>
          {recap.months.map((n, i) => (
            <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              <div
                style={{
                  width: "100%",
                  height: n === 0 ? 4 : Math.round((n / max) * 96),
                  background: n === max ? "#5a2134" : n === 0 ? "#e9dfd2" : "#e6bb61",
                  borderRadius: "4px 4px 2px 2px",
                }}
              />
              <span style={{ fontSize: 10, color: "#6b5a52" }}>{narrow[i]}</span>
            </div>
          ))}
        </div>
      </div>

      <p style={{ margin: "auto 0 0", textAlign: "center", fontSize: 13, letterSpacing: "0.08em", color: "#5a2134" }}>@myshelfie.space</p>
    </div>
  );
}

export function RecapPage() {
  const t = useTranslations("recap");
  const locale = useLocale();
  const params = useSearchParams();
  const { books, isLoading } = useBooks();

  const now = new Date();
  // Ocak'ta varsayılan geçen yıl (özet sezonu), diğer aylarda bu yıl
  const defaultYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
  const year = Number(params.get("year")) || defaultYear;

  const recap = useMemo(() => buildRecap(books, year), [books, year]);
  const [nextGoal, setNextGoal] = useState<number | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  /** Alıntı kartında gösterilen alıntı (birden fazlaysa kullanıcı seçer). */
  const [quoteIndex, setQuoteIndex] = useState(0);
  const quotes = recap.quotes;
  const quote = quotes[Math.min(quoteIndex, Math.max(quotes.length - 1, 0))] ?? null;
  const stepQuote = (dir: 1 | -1) => setQuoteIndex((i) => (i + dir + quotes.length) % quotes.length);
  const shelfRef = useRef<HTMLDivElement>(null);
  const quoteRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch<ReadingGoal>(`/api/goals/${year + 1}`)
      .then((goal) => !cancelled && setNextGoal(goal.targetBooks))
      .catch(() => !cancelled && setNextGoal(null));
    return () => {
      cancelled = true;
    };
  }, [year]);

  const download = async (node: HTMLDivElement | null, name: string) => {
    if (!node) return;
    setDownloading(name);
    try {
      const { toPng } = await import("html-to-image");
      const url = await toPng(node, { pixelRatio: 2, cacheBust: true, width: CARD_W, height: CARD_H });
      const link = document.createElement("a");
      link.download = `myshelfie-${year}-${name}.png`;
      link.href = url;
      link.click();
    } catch (error) {
      console.error("[recap] download", error);
    } finally {
      setDownloading(null);
    }
  };

  if (isLoading) return <PageLoading label={t("loading")} />;

  return (
    <div className="sf-page">
      {/* Diğer sayfalarla aynı kapsayıcı ve başlık: üst boşluk ve kenar payları tutarlı */}
      <div className="sf-container">
        <header className="sf-page-header">
          <div>
            <Link
              href={`/${locale}/stats`}
              className="sf-muted mb-3 inline-flex items-center gap-1.5 text-sm hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              {t("back")}
            </Link>
            <h1 className="sf-title-page">{t("title", { year })}</h1>
            <p className="sf-page-header-sub">{t("subtitle")}</p>
          </div>
        </header>

        {recap.books.length === 0 ? (
          <div className="rounded-panel border border-[var(--sf-edge)] bg-[var(--sf-ivory)] px-6 py-12 text-center">
            <BookTree className="mx-auto h-20 w-20" />
            <p className="mt-4 font-display text-xl font-semibold">{t("emptyTitle", { year })}</p>
            <p className="sf-muted mt-2">{t("emptyBody")}</p>
          </div>
        ) : (
          <div className="flex flex-wrap justify-center gap-10">
            {[
              { ref: shelfRef, name: "shelf", label: t("shelfLabel"), card: <ShelfCard recap={recap} t={t} locale={locale} />, picker: null },
              {
                ref: quoteRef,
                name: "quote",
                label: t("quoteLabel"),
                card: <QuoteCard recap={recap} quote={quote} nextGoal={nextGoal} t={t} locale={locale} />,
                // Birden fazla alıntı varsa: ‹ 2 / 5 › (indirilen görselde yer almaz)
                picker:
                  quotes.length > 1 ? (
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex items-center gap-2" role="group" aria-label={t("pickQuote")}>
                        <button type="button" onClick={() => stepQuote(-1)} aria-label={t("prevQuote")} className="sf-icon-button h-9 w-9">
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <span className="min-w-14 text-center text-sm font-semibold tabular-nums" aria-live="polite">
                          {quoteIndex + 1} / {quotes.length}
                        </span>
                        <button type="button" onClick={() => stepQuote(1)} aria-label={t("nextQuote")} className="sf-icon-button h-9 w-9">
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                      {quote && quote.text.length > LONG_QUOTE && <span className="sf-meta">{t("longQuote")}</span>}
                    </div>
                  ) : null,
              },
              { ref: statsRef, name: "numbers", label: t("statsLabel"), card: <StatsCard recap={recap} t={t} locale={locale} />, picker: null },
            ].map((item) => (
              <figure key={item.name} className="m-0 flex flex-col items-center gap-4">
                {/* Ekranda yarı boyut; indirilen görsel 1080×1920 */}
                <div className="overflow-hidden rounded-[18px] shadow-panel" style={{ width: CARD_W / 1.5, height: CARD_H / 1.5 }}>
                  <div style={{ transform: `scale(${1 / 1.5})`, transformOrigin: "top left" }}>
                    <div ref={item.ref}>{item.card}</div>
                  </div>
                </div>
                {item.picker}
                <figcaption className="flex items-center gap-3">
                  <span className="sf-muted text-sm">{item.label}</span>
                  <Button size="sm" onClick={() => void download(item.ref.current, item.name)} disabled={downloading !== null}>
                    <Download className="mr-1.5 h-4 w-4" />
                    {downloading === item.name ? t("downloading") : t("download")}
                  </Button>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
