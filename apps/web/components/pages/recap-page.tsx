"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ChevronLeft, ChevronRight, Share2, Volume2, VolumeX } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { ReadingGoal } from "@shelfie/types";

import { BookTree } from "@/components/recap/BookTree";
import { PageLoading } from "@/components/ui/glass";
import { apiFetch } from "@/lib/api";
import { useBooks } from "@/lib/booksQueries";
import { buildRecap, type Recap, type RecapQuote } from "@/lib/recap";

/* ============================================================================
   Yıl özeti: hikâye oynatıcı (Instagram hikâyesi gibi).
   Kartlar 540×960 çizilir; ekranda ölçeklenir, paylaşılırken 2× ölçekle
   1080×1920 PNG olur. Görsel tarayıcıda üretilir; veri cihazdan çıkmaz.
   Üstte ilerleme çubukları; kartlar kendiliğinden ilerler, sağa/sola
   dokunarak ya da ok tuşlarıyla geçilir, basılı tutunca durur.
   ========================================================================== */

const CARD_W = 540;
const CARD_H = 960;
/** Bir kartın ekranda kalma süresi. */
const SLIDE_MS = 6000;
const TICK_MS = 100;
/**
 * Arka plan müziği: "First Light Particles", Yoiyami (CC0, OpenGameArt).
 * 60 sn'ye kısaltılmış, başı ve sonu yumuşatılmış, döngüde çalar.
 * null yapılırsa sessiz çalışır ve ses düğmesi görünmez.
 */
const MUSIC_SRC: string | null = "/audio/recap.m4a";

const C = {
  burgundy: "#5a2134",
  wine: "#3b1a24",
  gold: "#e6bb61",
  cream: "#fef9f4",
  paper: "#f6eedd",
  navy: "#2d3a5c",
  forest: "#3e5a44",
  mutedInk: "#6b4a52",
  ochre: "#8a6a2f",
};

const SPINE_COLORS = [
  { bg: "#2d3a5c", fg: "#f1e6cf" },
  { bg: "#e6bb61", fg: "#3b1a24" },
  { bg: "#3e5a44", fg: "#f1e6cf" },
  { bg: "#8a6a2f", fg: "#fef9f4" },
  { bg: "#be8a9b", fg: "#3b1a24" },
  { bg: "#b27d78", fg: "#fef9f4" },
  { bg: "#6f8fb0", fg: "#fef9f4" },
  { bg: "#2b1e1a", fg: "#e6bb61" },
];

const hash = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const display: CSSProperties = { fontFamily: "var(--font-display)" };
const hand: CSSProperties = { fontFamily: "var(--font-hand)" };

type T = ReturnType<typeof useTranslations>;
type CardProps = { recap: Recap; t: T; locale: string };

/* ---------------------------------------------------------------------------
   Kart parçaları
   ------------------------------------------------------------------------- */

/**
 * Oynatıcıdaki kartın içeriği gelirken yarım saniyede hafifçe yukarı kayarak
 * belirir (zemin sabit). Paylaşım için çizilen kopyalarda kapalı; "hareketi
 * azalt" açıkken CSS ile kapanır.
 */
const EnterContext = createContext(false);

const ENTER_CSS = `
@keyframes sf-recap-enter { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
.sf-recap-enter { animation: sf-recap-enter 480ms cubic-bezier(0.22, 1, 0.36, 1) both; }
@keyframes sf-recap-rise { from { opacity: 0; transform: translateY(28px); } to { opacity: 1; transform: none; } }
@keyframes sf-recap-grow { from { transform: scaleY(0); } to { transform: scaleY(1); } }
@keyframes sf-recap-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes sf-recap-pop { from { opacity: 0; transform: scale(0.6); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .sf-recap-enter, .sf-recap-enter * { animation: none !important; } }
`;

/**
 * Kartın kendi küçük hareketi (raf dizilir, çubuklar büyür, yıldızlar dolar…):
 * yalnız oynatıcıda ve bir kez. Paylaşılan görselde kartlar son hâliyle çizilir.
 */
function motion(enter: boolean, name: "rise" | "grow" | "fade" | "pop", ms: number, delay = 0): CSSProperties {
  return enter ? { animation: `sf-recap-${name} ${ms}ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms both` } : {};
}

/** Alıntının harf harf yazılma süresi: harf başına ~18 ms; en az 0,6, en fazla 1,6 sn. */
const typeDuration = (length: number) => Math.min(1600, Math.max(600, length * 18));

/**
 * Metni el yazısıyla yazılıyormuş gibi harf harf açar (yalnız oynatıcıda;
 * "hareketi azalt" açıkken ve paylaşılan görselde tamamı görünür).
 */
function TypeOut({ text, delay = 300 }: { text: string; delay?: number }) {
  const enter = useContext(EnterContext);
  const [count, setCount] = useState(enter ? 0 : text.length);
  useEffect(() => {
    if (!enter || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCount(text.length);
      return;
    }
    setCount(0);
    let frame = 0;
    const start = performance.now() + delay;
    const duration = typeDuration(text.length);
    const tick = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - start) / duration));
      setCount(Math.round(text.length * k));
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [enter, text, delay]);
  return (
    <>
      {text.slice(0, count)}
      {/* Kalan kısım görünmez ama yer tutar: satırlar yazarken kaymaz */}
      <span style={{ visibility: "hidden" }}>{text.slice(count)}</span>
    </>
  );
}

/** Sayı 0'dan hedefe yükselir (yalnız oynatıcıda; "hareketi azalt" açıkken doğrudan). */
function CountUp({ value, locale }: { value: number; locale: string }) {
  const enter = useContext(EnterContext);
  const [shown, setShown] = useState(enter ? 0 : value);
  useEffect(() => {
    if (!enter || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - start - 250) / 900);
      setShown(Math.round(value * (1 - Math.pow(1 - Math.max(0, k), 3))));
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [enter, value]);
  return <>{shown.toLocaleString(locale)}</>;
}

function Card({ background, color, backdrop, children }: { background: string; color: string; backdrop?: ReactNode; children: ReactNode }) {
  const enter = useContext(EnterContext);
  return (
    <div
      style={{
        width: CARD_W,
        height: CARD_H,
        boxSizing: "border-box",
        background,
        color,
        fontFamily: "var(--font-sans)",
        display: "flex",
        flexDirection: "column",
        padding: "64px 52px 44px",
        overflow: "hidden",
        position: "relative",
        isolation: "isolate",
      }}
    >
      {backdrop}
      <div className={enter ? "sf-recap-enter" : undefined} style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
        {children}
      </div>
    </div>
  );
}

function Eyebrow({ children, color }: { children: ReactNode; color: string }) {
  return <p style={{ margin: 0, fontSize: 17, fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase", color }}>{children}</p>;
}

function Footer({ recap, t, dark, right }: { recap: Recap; t: T; dark?: boolean; right?: string }) {
  return (
    <div style={{ marginTop: "auto", paddingTop: 28, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <BookTree className="h-[30px] w-[30px]" simple />
        <span style={{ ...display, fontStyle: "italic", fontSize: 22, color: dark ? C.cream : C.burgundy }}>MyShelfie</span>
      </div>
      <span style={{ fontSize: 15, letterSpacing: "0.14em", textTransform: "uppercase", color: dark ? "rgba(254,249,244,0.7)" : C.mutedInk }}>
        {right ?? t("story.footer", { year: recap.year })}
      </span>
    </div>
  );
}

function Spines({ books }: { books: Recap["books"] }) {
  // Rafa en fazla 9 kitap sığar; fazlası "+N"
  const shown = books.slice(-9);
  const extra = books.length - shown.length;
  const enter = useContext(EnterContext);
  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 7, padding: "0 16px" }}>
        {shown.map((book, i) => {
          const h = hash(book.id);
          const color = SPINE_COLORS[h % SPINE_COLORS.length];
          const height = Math.min(190 + ((h >>> 4) % 60) + Math.min(book.pages, 800) / 30, 290);
          const width = 34 + ((h >>> 9) % 14) + Math.min(book.pages, 900) / 60;
          return (
            <div
              key={book.id}
              style={{
                width,
                height,
                background: color.bg,
                borderRadius: "3px 3px 1px 1px",
                boxShadow: "inset -3px 0 0 rgba(0,0,0,0.18), inset 2px 0 0 rgba(255,255,255,0.12)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                ...motion(enter, "rise", 520, 200 + i * 70),
              }}
            >
              <span style={{ ...display, writingMode: "vertical-rl", transform: "rotate(180deg)", fontSize: 13, color: color.fg, whiteSpace: "nowrap", overflow: "hidden", maxHeight: "88%" }}>
                {book.title}
              </span>
            </div>
          );
        })}
        {extra > 0 && <span style={{ ...display, fontSize: 26, color: C.burgundy, paddingBottom: 10, paddingLeft: 4 }}>+{extra}</span>}
      </div>
      <div style={{ height: 16, background: "linear-gradient(180deg,#b8875a 0%,#8a5d38 55%,#6b4528 100%)", borderRadius: 2, boxShadow: "0 10px 18px rgba(0,0,0,0.25)" }} />
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Kartlar
   ------------------------------------------------------------------------- */

/**
 * Giriş kartının alt köşesindeki açık kitap: yalnız hatlar, çok soluk, hafif eğik
 * ve sağdan taşıyor (mobil › RecapCards ile aynı çizim). Ekranda havadaki sayfa
 * yavaşça kalkıp iner ve kitap hafifçe süzülür; paylaşılan görselde ve
 * "hareketi azalt" açıkken durağandır.
 */
const BOOK_PAGE_A = "M302 364 C 352 302 412 264 474 258 C 456 332 444 420 450 512 C 404 522 344 544 302 600";
const BOOK_PAGE_B = "M302 364 C 320 296 346 250 380 226 C 372 310 366 410 372 508 C 350 526 324 556 302 600";

function OpenBookLines({ animated }: { animated: boolean }) {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduce(query.matches);
  }, []);
  const moving = animated && !reduce;
  return (
    <svg
      aria-hidden="true"
      width={CARD_W}
      height={CARD_H}
      viewBox={`0 0 ${CARD_W} ${CARD_H}`}
      fill="none"
      stroke="rgba(254,249,244,0.14)"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ position: "absolute", inset: 0, zIndex: -1 }}
    >
      <g>
        {moving && <animateTransform attributeName="transform" type="translate" values="0 0;0 -8;0 0" dur="7s" repeatCount="indefinite" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" />}
        <g transform="translate(346 706) rotate(-9) scale(0.96) translate(-300 -470)">
          <path d="M300 360 C 250 322 170 300 88 318 C 82 400 77 482 70 566 C 150 551 232 560 300 604" />
          <path d="M300 360 C 352 318 432 304 508 326 C 513 410 518 490 524 572 C 446 556 370 562 300 604" />
          <path d="M300 360 C 297 440 303 520 300 604" />
          <path d="M300 618 C 240 572 150 565 66 582" />
          <path d="M300 618 C 360 574 450 570 528 588" />
          <path d="M70 566 L 66 582" />
          <path d="M524 572 L 528 588" />
          <path d="M112 360 C 160 346 220 350 270 380" />
          <path d="M108 398 C 168 384 214 392 268 418" />
          <path d="M106 438 C 150 426 196 430 246 452" />
          <path d="M104 476 C 170 464 222 474 266 498" />
          <path d="M102 516 C 140 508 176 510 206 520" />
          <path d="M330 470 C 362 452 398 444 430 446" />
          <path d="M326 506 C 360 490 392 484 426 488" />
          <path d={BOOK_PAGE_A}>
            {moving && (
              <animate
                attributeName="d"
                values={`${BOOK_PAGE_A};${BOOK_PAGE_B};${BOOK_PAGE_A}`}
                dur="7s"
                repeatCount="indefinite"
                calcMode="spline"
                keySplines="0.45 0 0.55 1;0.45 0 0.55 1"
              />
            )}
          </path>
        </g>
      </g>
    </svg>
  );
}

function IntroCard({ recap, t, animated = false }: CardProps & { animated?: boolean }) {
  return (
    <Card background={C.burgundy} color={C.cream} backdrop={<OpenBookLines animated={animated} />}>
      <Eyebrow color={C.gold}>{t("story.intro.eyebrow")}</Eyebrow>
      <p style={{ ...display, margin: "110px 0 0", fontSize: 170, lineHeight: 0.9, fontWeight: 600, letterSpacing: "-0.03em" }}>{recap.year}</p>
      <p style={{ ...display, margin: "44px 0 0", fontStyle: "italic", fontSize: 48, lineHeight: 1.12 }}>{t("story.intro.title")}</p>
      <p style={{ margin: "26px 0 0", fontSize: 22, lineHeight: 1.5, color: "rgba(254,249,244,0.78)" }}>{t("story.intro.body")}</p>
      <Footer recap={recap} t={t} dark />
    </Card>
  );
}

function ShelfCard({ recap, t, locale }: CardProps) {
  return (
    <Card background={C.cream} color={C.wine}>
      <Eyebrow color={C.ochre}>{t("story.shelf.eyebrow")}</Eyebrow>
      <p style={{ ...display, margin: "24px 0 0", fontSize: 128, lineHeight: 0.95, fontWeight: 600, letterSpacing: "-0.02em", color: C.burgundy }}>
        {t("card.books", { count: recap.books.length })}
      </p>
      <p style={{ ...display, margin: "16px 0 0", fontStyle: "italic", fontSize: 34, lineHeight: 1.2 }}>
        {t("story.shelf.pages", { pages: recap.pages.toLocaleString(locale) })}
      </p>
      <div style={{ marginTop: "auto" }}>
        <Spines books={recap.books} />
      </div>
      <Footer recap={recap} t={t} />
    </Card>
  );
}

function monthNames(locale: string, style: "narrow" | "long") {
  return Array.from({ length: 12 }, (_, i) => new Date(2026, i, 1).toLocaleDateString(locale, { month: style }));
}

function MonthCard({ recap, t, locale }: CardProps) {
  const max = Math.max(...recap.months);
  const busiest = recap.months.indexOf(max);
  const narrow = monthNames(locale, "narrow");
  const long = monthNames(locale, "long");
  const enter = useContext(EnterContext);
  return (
    <Card background={C.navy} color={C.cream}>
      <Eyebrow color={C.gold}>{t("story.month.eyebrow")}</Eyebrow>
      {/* Uzun ay adları (December, September) karta sığsın diye yazı küçülür */}
      <p
        style={{
          ...display,
          margin: "24px 0 0",
          fontSize: Math.min(104, Math.floor((CARD_W - 104) / (long[busiest].length * 0.64))),
          lineHeight: 1,
          fontWeight: 600,
          textTransform: "capitalize",
          whiteSpace: "nowrap",
        }}
      >
        {long[busiest]}
      </p>
      <p style={{ ...display, margin: "16px 0 0", fontStyle: "italic", fontSize: 34, color: "rgba(254,249,244,0.85)" }}>
        {t("story.month.body", { count: max })}
      </p>
      <div style={{ marginTop: "auto", height: 290, display: "flex", alignItems: "flex-end", gap: 9 }}>
        {recap.months.map((n, i) => (
          <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
            {/* Ayın kitap sayısı çubuğun üstünde; en yoğun ay altın ve kalın */}
            {n > 0 && (
              <span
                style={{
                  ...display,
                  fontSize: i === busiest ? 26 : 17,
                  fontWeight: i === busiest ? 600 : 400,
                  lineHeight: 1,
                  color: i === busiest ? C.gold : "rgba(254,249,244,0.75)",
                  ...motion(enter, "fade", 400, 700 + i * 30),
                }}
              >
                {n}
              </span>
            )}
            <div
              style={{
                width: "100%",
                height: n === 0 ? 6 : Math.max(14, Math.round((n / max) * 210)),
                background: i === busiest ? C.gold : "rgba(254,249,244,0.28)",
                borderRadius: 5,
                transformOrigin: "bottom",
                ...motion(enter, "grow", 650, 200 + i * 40),
              }}
            />
            <span style={{ fontSize: 15, color: "rgba(254,249,244,0.7)" }}>{narrow[i]}</span>
          </div>
        ))}
      </div>
      <Footer recap={recap} t={t} dark />
    </Card>
  );
}

function BookCard({ recap, t, locale }: CardProps) {
  const book = recap.favorite ?? recap.longest;
  const longest = recap.longest && recap.longest.id !== book?.id ? recap.longest : null;
  const rating = book?.rating ?? 0;
  const enter = useContext(EnterContext);
  return (
    <Card background={C.forest} color={C.cream}>
      <Eyebrow color={C.gold}>{recap.favorite ? t("story.book.eyebrow") : t("card.longest")}</Eyebrow>
      {book && (
        <>
          <div
            style={{
              margin: "44px auto 0",
              ...motion(enter, "rise", 600, 150),
              width: 230,
              height: 340,
              boxSizing: "border-box",
              borderRadius: "5px 14px 14px 5px",
              background: C.gold,
              color: C.wine,
              boxShadow: "0 24px 50px rgba(0,0,0,0.35), inset 6px 0 0 rgba(0,0,0,0.12)",
              padding: "30px 24px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <span style={{ ...display, fontSize: 32, lineHeight: 1.1, fontWeight: 600, display: "-webkit-box", WebkitLineClamp: 5, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
              {book.title}
            </span>
            <span style={{ fontSize: 17, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{book.author}</span>
          </div>
          {rating > 0 && (
            <p style={{ margin: "30px 0 0", textAlign: "center", fontSize: 36, letterSpacing: "0.12em", color: C.gold }}>
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} style={{ display: "inline-block", color: i < rating ? C.gold : "rgba(254,249,244,0.25)", ...motion(enter, "pop", 360, 650 + i * 110) }}>
                  ★
                </span>
              ))}
            </p>
          )}
        </>
      )}
      {longest && (
        <p style={{ margin: "auto 0 0", borderTop: "1px solid rgba(254,249,244,0.25)", paddingTop: 22, fontSize: 22, lineHeight: 1.5, color: "rgba(254,249,244,0.85)" }}>
          {t("story.book.longest", { title: longest.title, pages: longest.pages.toLocaleString(locale) })}
        </p>
      )}
      <Footer recap={recap} t={t} dark />
    </Card>
  );
}

/** Kartta 6 satırdan uzun alıntı "…" ile kesilir. */
const LONG_QUOTE = 200;

function QuoteCard({ recap, t, quote }: CardProps & { quote: RecapQuote }) {
  const enter = useContext(EnterContext);
  return (
    <Card background={C.paper} color={C.wine}>
      <Eyebrow color={C.ochre}>{t("card.quoteEyebrow")}</Eyebrow>
      <div
        style={{
          marginTop: 36,
          flex: 1,
          minHeight: 0,
          borderRadius: 8,
          backgroundColor: "#fffdf7",
          backgroundImage: "repeating-linear-gradient(180deg, transparent 0, transparent 51px, rgba(90,33,52,0.14) 51px, rgba(90,33,52,0.14) 52px)",
          borderLeft: "3px solid rgba(178,125,120,0.6)",
          boxShadow: "0 14px 36px rgba(59,26,36,0.12)",
          padding: "44px 34px 32px 40px",
          display: "flex",
          flexDirection: "column",
          ...motion(enter, "rise", 600, 150),
        }}
      >
        <p
          style={{
            ...hand,
            margin: 0,
            fontSize: quote.text.length > 160 ? 30 : 37,
            lineHeight: "52px",
            color: C.burgundy,
            display: "-webkit-box",
            WebkitLineClamp: 8,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          <TypeOut text={`“${quote.text}”`} />
        </p>
        <div style={{ marginTop: "auto", paddingTop: 24, display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ ...display, fontSize: 24, fontWeight: 600 }}>{quote.book.title}</span>
          <span style={{ fontSize: 18, color: C.mutedInk }}>
            {quote.book.author}
            {quote.page ? ` · ${t("card.page", { page: quote.page })}` : ""}
          </span>
        </div>
      </div>
      <p style={{ margin: "22px 0 0", fontSize: 20, color: C.mutedInk, ...motion(enter, "fade", 400, 700) }}>{t("story.quote.count", { count: recap.quoteCount })}</p>
      <Footer recap={recap} t={t} />
    </Card>
  );
}

function FinalCard({ recap, t, locale, nextGoal }: CardProps & { nextGoal: number | null }) {
  const avg = recap.books.length ? Math.round(recap.pages / recap.books.length) : 0;
  const stats = [
    { value: recap.books.length, label: t("story.final.books") },
    { value: recap.pages, label: t("story.final.pages") },
    { value: recap.quoteCount, label: t("story.final.quotes") },
    { value: avg, label: t("story.final.avg") },
  ];
  const enter = useContext(EnterContext);
  return (
    <Card background={C.wine} color={C.cream}>
      {/* Önce bu yılın rakamları, altta gelecek yılın hedefi: ikisi ayrı başlıklı */}
      <Eyebrow color={C.gold}>{t("story.final.eyebrow")}</Eyebrow>
      <p style={{ ...display, margin: "24px 0 0", fontSize: 76, lineHeight: 1.02, fontWeight: 600 }}>{t("story.final.title", { year: recap.year })}</p>
      <div style={{ marginTop: 40, display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 14 }}>
        {stats.map((s) => (
          <div key={s.label} style={{ borderRadius: 20, background: "rgba(254,249,244,0.08)", padding: "20px 22px" }}>
            <div style={{ ...display, fontSize: 44, fontWeight: 600, lineHeight: 1 }}>
              <CountUp value={s.value} locale={locale} />
            </div>
            <div style={{ marginTop: 8, fontSize: 17, color: "rgba(254,249,244,0.75)" }}>{s.label}</div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: "auto", borderRadius: 20, border: "1px solid rgba(230,187,97,0.45)", padding: "22px 24px", ...motion(enter, "rise", 600, 1100) }}>
        <p style={{ margin: 0, fontSize: 15, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase", color: C.gold }}>
          {t("story.final.nextLabel", { year: recap.year + 1 })}
        </p>
        <p style={{ ...display, margin: "10px 0 0", fontSize: 30, lineHeight: 1.2 }}>
          {nextGoal ? t("story.final.goal", { count: nextGoal }) : t("story.final.noGoal")}
        </p>
      </div>
      <Footer recap={recap} t={t} dark right="myshelfie.space" />
    </Card>
  );
}

/* ---------------------------------------------------------------------------
   Görsel üretme ve paylaşma
   ------------------------------------------------------------------------- */

async function renderPng(node: HTMLElement, name: string): Promise<File> {
  const { toBlob } = await import("html-to-image");
  const blob = await toBlob(node, { pixelRatio: 2, cacheBust: true, width: CARD_W, height: CARD_H });
  if (!blob) throw new Error("Görsel üretilemedi");
  return new File([blob], name, { type: "image/png" });
}

/**
 * Telefonda paylaşım menüsü (Web Share API, dosyalarla); desteklenmiyorsa ya da
 * tarayıcı izin vermezse dosyalar indirilir. Kullanıcı menüyü kapatırsa bir şey yapılmaz.
 */
async function shareOrDownload(files: File[]) {
  if (typeof navigator !== "undefined" && navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      // NotAllowedError (görsel üretimi uzun sürdü, dokunma izni düştü) vb.: indir
    }
  }
  for (const file of files) {
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.download = file.name;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

/**
 * Kutunun genişliğini izler (kart ölçeği için). Callback ref: kutu sayfa
 * yüklendikten sonra çizildiğinde de gözlem başlar.
 */
function useWidth() {
  const [width, setWidth] = useState(0);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!el) return;
    setWidth(el.getBoundingClientRect().width);
    observer.current = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.current.observe(el);
  }, []);
  useEffect(() => () => observer.current?.disconnect(), []);
  return [ref, width] as const;
}

/* ---------------------------------------------------------------------------
   Sayfa
   ------------------------------------------------------------------------- */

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

  /** Alıntı kartında gösterilen alıntı (birden fazlaysa kullanıcı seçer). */
  const [quoteIndex, setQuoteIndex] = useState(0);
  const quotes = recap.quotes;
  const quote = quotes[Math.min(quoteIndex, Math.max(quotes.length - 1, 0))] ?? null;
  const stepQuote = (dir: 1 | -1) => setQuoteIndex((i) => (i + dir + quotes.length) % quotes.length);

  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [held, setHeld] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [muted, setMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const captureRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [stageRef, stageWidth] = useWidth();

  useEffect(() => {
    let cancelled = false;
    apiFetch<ReadingGoal>(`/api/goals/${year + 1}`)
      .then((goal) => !cancelled && setNextGoal(goal.targetBooks))
      .catch(() => !cancelled && setNextGoal(null));
    return () => {
      cancelled = true;
    };
  }, [year]);

  const props = { recap, t, locale };
  const slides = [
    { key: "intro", label: t("story.intro.eyebrow"), node: <IntroCard {...props} /> },
    { key: "shelf", label: t("shelfLabel"), node: <ShelfCard {...props} /> },
    { key: "month", label: t("story.month.eyebrow"), node: <MonthCard {...props} /> },
    ...(recap.favorite || recap.longest ? [{ key: "book", label: t("story.book.eyebrow"), node: <BookCard {...props} /> }] : []),
    ...(quote ? [{ key: "quote", label: t("quoteLabel"), node: <QuoteCard {...props} quote={quote} /> }] : []),
    { key: "final", label: t("story.final.eyebrow"), node: <FinalCard {...props} nextGoal={nextGoal} /> },
  ];
  const count = slides.length;
  const current = slides[Math.min(index, count - 1)];
  const isFirst = index === 0;
  const isLast = index >= count - 1;

  const go = useCallback(
    (next: number) => {
      setIndex(Math.max(0, Math.min(count - 1, next)));
      setProgress(0);
    },
    [count],
  );

  // Kendiliğinden ilerleme: giriş kartı düğmeyi bekler, son kartta durur
  const paused = held || sharing || isFirst || isLast;
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      setProgress((p) => p + TICK_MS / SLIDE_MS);
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [paused, index]);

  useEffect(() => {
    if (progress >= 1) go(index + 1);
  }, [progress, index, go]);

  // Ok tuşları
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, go]);

  // Müzik yalnızca "Özetini gör"e basıldıktan sonra çalar (tarayıcılar otomatik sesi engeller)
  const start = () => {
    const audio = audioRef.current;
    if (audio && !muted) {
      audio.volume = 0.5;
      void audio.play().catch(() => undefined);
    }
    go(1);
  };

  const toggleMute = () => {
    const audio = audioRef.current;
    setMuted((m) => {
      if (audio) {
        if (m) void audio.play().catch(() => undefined);
        else audio.pause();
      }
      return !m;
    });
  };

  const fileName = (key: string) => `myshelfie-${year}-${key}.png`;

  const shareCurrent = async () => {
    const node = captureRefs.current[current.key];
    if (!node) return;
    setSharing(true);
    try {
      await shareOrDownload([await renderPng(node, fileName(current.key))]);
    } catch (error) {
      console.error("[recap] share", error);
    } finally {
      setSharing(false);
    }
  };

  const shareAll = async () => {
    setSharing(true);
    try {
      const files: File[] = [];
      for (const slide of slides) {
        const node = captureRefs.current[slide.key];
        if (node) files.push(await renderPng(node, fileName(slide.key)));
      }
      await shareOrDownload(files);
    } catch (error) {
      console.error("[recap] share all", error);
    } finally {
      setSharing(false);
    }
  };

  if (isLoading) return <PageLoading label={t("loading")} />;

  const scale = stageWidth / CARD_W;
  const hold = () => setHeld(true);
  const release = () => setHeld(false);

  return (
    <div className="sf-page">
      <style>{ENTER_CSS}</style>
      <div className="sf-container">
        <header className="sf-page-header">
          <div>
            <Link href={`/${locale}/stats`} className="sf-muted mb-3 inline-flex items-center gap-1.5 text-sm hover:underline">
              <ArrowLeft className="h-4 w-4" />
              {t("back")}
            </Link>
            <h1 className="sf-title-page">{t("title", { year })}</h1>
            <p className="sf-page-header-sub">{t("story.subtitle")}</p>
          </div>
        </header>

        {recap.books.length === 0 ? (
          <div className="rounded-panel border border-[var(--sf-edge)] bg-[var(--sf-ivory)] px-6 py-12 text-center">
            <BookTree className="mx-auto h-20 w-20" />
            <p className="mt-4 font-display text-xl font-semibold">{t("emptyTitle", { year })}</p>
            <p className="sf-muted mt-2">{t("emptyBody")}</p>
          </div>
        ) : (
          <section aria-roledescription="carousel" aria-label={t("title", { year })} className="flex items-center justify-center gap-4">
            <div className="hidden shrink-0 md:block">
              <button type="button" onClick={() => go(index - 1)} disabled={isFirst} aria-label={t("story.prev")} className="sf-icon-button h-11 w-11 disabled:opacity-30">
                <ChevronLeft className="h-5 w-5" />
              </button>
            </div>

            {/* Oynatıcı: 9:16 kart, ekran yüksekliğine sığar */}
            <div className="flex w-full flex-col gap-3" style={{ maxWidth: "min(420px, calc((100svh - 260px) * 9 / 16))" }}>
              <div className="flex items-center gap-2">
                <div className="flex flex-1 gap-1" aria-hidden="true">
                  {slides.map((slide, i) => (
                    <div key={slide.key} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
                      <div
                        className="h-full bg-white"
                        style={{ width: `${i < index ? 100 : i === index ? (isFirst || isLast ? 100 : progress * 100) : 0}%` }}
                      />
                    </div>
                  ))}
                </div>
                {MUSIC_SRC && (
                  <button type="button" onClick={toggleMute} aria-label={muted ? t("story.unmute") : t("story.mute")} className="sf-icon-button h-9 w-9">
                    {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </button>
                )}
              </div>

              <div
                ref={stageRef}
                className="relative w-full overflow-hidden rounded-[22px] shadow-panel"
                style={{ aspectRatio: `${CARD_W} / ${CARD_H}` }}
              >
                {stageWidth > 0 && (
                  <div style={{ width: CARD_W, height: CARD_H, transform: `scale(${scale})`, transformOrigin: "top left" }}>
                    {/* Giriş kartı ekranda hareketli; paylaşılan görselde durağan */}
                    {/* key: her kart yeniden takılır, giriş hareketi her kartta çalışır */}
                    <EnterContext.Provider key={current.key} value>
                      {current.key === "intro" ? <IntroCard {...props} animated /> : current.node}
                    </EnterContext.Provider>
                  </div>
                )}
                {!isFirst && (
                  <>
                    <button
                      type="button"
                      aria-label={t("story.prev")}
                      onClick={() => go(index - 1)}
                      onPointerDown={hold}
                      onPointerUp={release}
                      onPointerLeave={release}
                      className="absolute inset-y-0 left-0 w-[35%] cursor-pointer"
                    />
                    <button
                      type="button"
                      aria-label={t("story.next")}
                      onClick={() => go(index + 1)}
                      onPointerDown={hold}
                      onPointerUp={release}
                      onPointerLeave={release}
                      className="absolute inset-y-0 right-0 w-[65%] cursor-pointer"
                    />
                  </>
                )}
              </div>

              {/* Alıntı kartında birden fazla alıntı varsa: ‹ 2 / 5 › (paylaşılan görselde yer almaz) */}
              {current.key === "quote" && quotes.length > 1 && (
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
              )}

              {isFirst ? (
                <button type="button" onClick={start} className="h-12 rounded-full bg-[#e6bb61] font-semibold text-[#3b1a24] transition-opacity hover:opacity-90">
                  {t("story.intro.cta")}
                </button>
              ) : isLast ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void shareAll()}
                    disabled={sharing}
                    className="h-12 flex-1 rounded-full bg-[#e6bb61] font-semibold text-[#3b1a24] transition-opacity hover:opacity-90 disabled:opacity-60"
                  >
                    {sharing ? t("downloading") : t("story.shareAll")}
                  </button>
                  <button
                    type="button"
                    onClick={() => void shareCurrent()}
                    disabled={sharing}
                    className="h-12 flex-1 rounded-full border border-white/25 bg-white/10 font-semibold text-white transition-colors hover:bg-white/15 disabled:opacity-60"
                  >
                    {t("story.shareMoment")}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void shareCurrent()}
                  disabled={sharing}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 font-semibold text-white transition-colors hover:bg-white/15 disabled:opacity-60"
                >
                  <Share2 className="h-4 w-4" />
                  {sharing ? t("downloading") : t("story.shareMoment")}
                </button>
              )}
              <p className="sr-only" aria-live="polite">
                {t("story.position", { current: index + 1, total: count, label: current.label })}
              </p>
            </div>

            <div className="hidden shrink-0 md:block">
              <button type="button" onClick={() => go(index + 1)} disabled={isLast} aria-label={t("story.next")} className="sf-icon-button h-11 w-11 disabled:opacity-30">
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </section>
        )}
      </div>

      {/* Paylaşım için tam boyutlu kartlar: ekran dışında çizilir, 1080×1920 PNG buradan alınır */}
      {recap.books.length > 0 && (
        <div aria-hidden="true" style={{ position: "fixed", left: -20000, top: 0, pointerEvents: "none" }}>
          {slides.map((slide) => (
            <div
              key={slide.key}
              ref={(el) => {
                captureRefs.current[slide.key] = el;
              }}
              style={{ width: CARD_W, height: CARD_H }}
            >
              {slide.node}
            </div>
          ))}
        </div>
      )}

      {MUSIC_SRC && <audio ref={audioRef} src={MUSIC_SRC} loop preload="none" />}
    </div>
  );
}
