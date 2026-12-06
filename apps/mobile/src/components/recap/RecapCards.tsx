import type { Book } from "@shelfie/types";
import type { ReactNode } from "react";
import { Text, View, type TextStyle } from "react-native";

import { BookTree } from "@/components/recap/BookTree";
import type { MessageKey } from "@/i18n";
import type { Recap, RecapQuote } from "@/lib/recap";
import { fonts } from "@/theme";

/* ============================================================================
   Yıl özeti hikâye kartları (web › components/pages/recap-page ile aynı tasarım).
   Her kart 540×960 tasarım ölçüsünde yazılır; ekranda <ScaledCard> ile
   küçültülür, paylaşılan görsel 1080×1920 alınır.
   ========================================================================== */

export const BASE_W = 540;
export const BASE_H = 960;

export type T = (key: MessageKey, params?: Record<string, string | number>) => string;
export interface CardProps {
  recap: Recap;
  t: T;
  locale: string;
}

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
  creamSoft: "rgba(254,249,244,0.78)",
  creamFaint: "rgba(254,249,244,0.7)",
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

/**
 * Kitap kimliğinden sabit sayı: her kitap hep aynı renk ve boyda çizilir.
 * Dizgi yayma ([...text]) yerine düz döngü: mobil derlemede yayma her kitaba
 * aynı değeri verip rafı tek renk yapıyordu.
 */
function hash(text: string) {
  let h = 7;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

/** Tekil/çoğul: count 1 ise "<key>One". */
export const tp = (t: T, key: string, count: number, params: Record<string, string | number> = {}) =>
  t((count === 1 ? `${key}One` : key) as MessageKey, { count, ...params });

/** 540×960 kartı verilen genişliğe ölçekler. ref paylaşım için yakalanan kutudur. */
export function ScaledCard({ width, children, cardRef }: { width: number; children: ReactNode; cardRef?: React.Ref<View> }) {
  const k = width / BASE_W;
  return (
    <View ref={cardRef} collapsable={false} style={{ width, height: width * (BASE_H / BASE_W), overflow: "hidden" }}>
      <View style={{ width: BASE_W, height: BASE_H, transform: [{ scale: k }], transformOrigin: "top left" }}>{children}</View>
    </View>
  );
}

/* ---------------------------------------------------------------------------
   Kart parçaları
   ------------------------------------------------------------------------- */

function Card({ background, children }: { background: string; children: ReactNode }) {
  return (
    <View style={{ width: BASE_W, height: BASE_H, backgroundColor: background, paddingTop: 64, paddingHorizontal: 52, paddingBottom: 44, overflow: "hidden" }}>
      {children}
    </View>
  );
}

function Eyebrow({ children, color, locale }: { children: string; color: string; locale: string }) {
  return <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 17, letterSpacing: 3, color }}>{children.toLocaleUpperCase(locale)}</Text>;
}

function Footer({ recap, t, locale, dark, right }: CardProps & { dark?: boolean; right?: string }) {
  return (
    <View style={{ marginTop: "auto", paddingTop: 28, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <BookTree size={30} simple />
        <Text style={{ fontFamily: fonts.serifItalic, fontSize: 22, color: dark ? C.cream : C.burgundy }}>MyShelfie</Text>
      </View>
      <Text style={{ fontFamily: fonts.sans, fontSize: 15, letterSpacing: 2, color: dark ? C.creamFaint : C.mutedInk }}>
        {(right ?? t("recap.story.footer", { year: recap.year })).toLocaleUpperCase(locale)}
      </Text>
    </View>
  );
}

function Spine({ book }: { book: Book }) {
  const h = hash(book.id);
  const color = SPINE_COLORS[h % SPINE_COLORS.length];
  const height = Math.min(190 + ((h >>> 4) % 60) + Math.min(book.pages, 800) / 30, 290);
  const width = 34 + ((h >>> 9) % 14) + Math.min(book.pages, 900) / 60;
  const label = height * 0.88;
  return (
    <View
      style={{
        width,
        height,
        backgroundColor: color.bg,
        borderTopLeftRadius: 3,
        borderTopRightRadius: 3,
        overflow: "hidden",
        borderRightWidth: 3,
        borderRightColor: "rgba(0,0,0,0.18)",
      }}
    >
      {/* Sırt yazısı aşağıdan yukarı okunur (web › writing-mode + rotate 180) */}
      <View
        style={{
          position: "absolute",
          width: label,
          height: width,
          left: (width - label) / 2 - 1.5,
          top: (height - width) / 2,
          justifyContent: "center",
          transform: [{ rotate: "-90deg" }],
        }}
      >
        <Text numberOfLines={1} style={{ fontFamily: fonts.serifRegular, fontSize: 13, color: color.fg, textAlign: "center" }}>
          {book.title}
        </Text>
      </View>
    </View>
  );
}

function Shelf({ books }: { books: Book[] }) {
  // Rafa en fazla 9 kitap sığar; fazlası "+N"
  const shown = books.slice(-9);
  const extra = books.length - shown.length;
  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 7, paddingHorizontal: 16 }}>
        {shown.map((book) => (
          <Spine key={book.id} book={book} />
        ))}
        {extra > 0 && <Text style={{ fontFamily: fonts.serifRegular, fontSize: 26, color: C.burgundy, paddingBottom: 10, paddingLeft: 4 }}>+{extra}</Text>}
      </View>
      <View style={{ height: 16, borderRadius: 2, backgroundColor: "#a0704a", borderBottomWidth: 6, borderBottomColor: "#6b4528" }} />
    </View>
  );
}

/* ---------------------------------------------------------------------------
   Kartlar
   ------------------------------------------------------------------------- */

export function IntroCard(props: CardProps) {
  const { recap, t, locale } = props;
  return (
    <Card background={C.burgundy}>
      <Eyebrow color={C.gold} locale={locale}>
        {t("recap.story.intro.eyebrow")}
      </Eyebrow>
      <Text style={{ marginTop: 100, fontFamily: fonts.serif, fontSize: 170, lineHeight: 170, letterSpacing: -5, color: C.cream }}>{recap.year}</Text>
      <Text style={{ marginTop: 36, fontFamily: fonts.serifItalic, fontSize: 48, lineHeight: 54, color: C.cream }}>{t("recap.story.intro.title")}</Text>
      <Text style={{ marginTop: 26, fontFamily: fonts.sans, fontSize: 22, lineHeight: 33, color: C.creamSoft }}>{t("recap.story.intro.body")}</Text>
      <Footer {...props} dark />
    </Card>
  );
}

export function ShelfCard(props: CardProps) {
  const { recap, t, locale } = props;
  return (
    <Card background={C.cream}>
      <Eyebrow color={C.ochre} locale={locale}>
        {t("recap.story.shelf.eyebrow")}
      </Eyebrow>
      <Text adjustsFontSizeToFit numberOfLines={1} style={{ marginTop: 24, fontFamily: fonts.serif, fontSize: 128, lineHeight: 130, letterSpacing: -2, color: C.burgundy }}>
        {tp(t, "recap.card.books", recap.books.length)}
      </Text>
      <Text style={{ marginTop: 16, fontFamily: fonts.serifItalic, fontSize: 34, lineHeight: 41, color: C.wine }}>
        {t("recap.story.shelf.pages", { pages: recap.pages.toLocaleString(locale) })}
      </Text>
      <View style={{ marginTop: "auto" }}>
        <Shelf books={recap.books} />
      </View>
      <Footer {...props} />
    </Card>
  );
}

/** Ay adları kullanıcının dilinde; grafik etiketi baş harf (Hermes'te "narrow" her sürümde yok). */
function monthNames(locale: string) {
  return Array.from({ length: 12 }, (_, i) => new Date(2026, i, 1).toLocaleDateString(locale, { month: "long" }));
}

export function MonthCard(props: CardProps) {
  const { recap, t, locale } = props;
  const max = Math.max(...recap.months);
  const busiest = recap.months.indexOf(max);
  const names = monthNames(locale);
  const name = names[busiest].charAt(0).toLocaleUpperCase(locale) + names[busiest].slice(1);
  const big: TextStyle = { marginTop: 24, fontFamily: fonts.serif, fontSize: 104, lineHeight: 110, color: C.cream };
  return (
    <Card background={C.navy}>
      <Eyebrow color={C.gold} locale={locale}>
        {t("recap.story.month.eyebrow")}
      </Eyebrow>
      {/* Uzun ay adları (December, September) karta sığsın diye küçülür */}
      <Text adjustsFontSizeToFit numberOfLines={1} style={big}>
        {name}
      </Text>
      <Text style={{ marginTop: 16, fontFamily: fonts.serifItalic, fontSize: 34, lineHeight: 41, color: "rgba(254,249,244,0.85)" }}>
        {tp(t, "recap.story.month.body", max)}
      </Text>
      <View style={{ marginTop: "auto", height: 290, flexDirection: "row", alignItems: "flex-end", gap: 9 }}>
        {recap.months.map((n, i) => (
          <View key={i} style={{ flex: 1, alignItems: "center", gap: 10 }}>
            {/* Ayın kitap sayısı çubuğun üstünde; en yoğun ay altın ve kalın */}
            {n > 0 && (
              <Text
                style={{
                  fontFamily: i === busiest ? fonts.serif : fonts.serifRegular,
                  fontSize: i === busiest ? 26 : 17,
                  color: i === busiest ? C.gold : "rgba(254,249,244,0.75)",
                }}
              >
                {n}
              </Text>
            )}
            <View
              style={{
                width: "100%",
                height: n === 0 ? 6 : Math.max(14, Math.round((n / max) * 210)),
                borderRadius: 5,
                backgroundColor: i === busiest ? C.gold : "rgba(254,249,244,0.28)",
              }}
            />
            <Text style={{ fontFamily: fonts.sans, fontSize: 15, color: C.creamFaint }}>{names[i].charAt(0).toLocaleUpperCase(locale)}</Text>
          </View>
        ))}
      </View>
      <Footer {...props} dark />
    </Card>
  );
}

export function BookCard(props: CardProps) {
  const { recap, t, locale } = props;
  const book = recap.favorite ?? recap.longest;
  const longest = recap.longest && recap.longest.id !== book?.id ? recap.longest : null;
  const rating = book?.rating ?? 0;
  return (
    <Card background={C.forest}>
      <Eyebrow color={C.gold} locale={locale}>
        {recap.favorite ? t("recap.story.book.eyebrow") : t("recap.card.longest")}
      </Eyebrow>
      {book && (
        <>
          <View
            style={{
              marginTop: 44,
              alignSelf: "center",
              width: 230,
              height: 340,
              borderTopLeftRadius: 5,
              borderBottomLeftRadius: 5,
              borderTopRightRadius: 14,
              borderBottomRightRadius: 14,
              backgroundColor: C.gold,
              borderLeftWidth: 6,
              borderLeftColor: "rgba(0,0,0,0.12)",
              paddingVertical: 30,
              paddingHorizontal: 24,
              justifyContent: "space-between",
              shadowColor: "#000",
              shadowOpacity: 0.35,
              shadowRadius: 25,
              shadowOffset: { width: 0, height: 24 },
            }}
          >
            <Text numberOfLines={5} style={{ fontFamily: fonts.serif, fontSize: 32, lineHeight: 35, color: C.wine }}>
              {book.title}
            </Text>
            <Text numberOfLines={1} style={{ fontFamily: fonts.sans, fontSize: 17, color: C.wine }}>
              {book.author}
            </Text>
          </View>
          {rating > 0 && (
            <Text style={{ marginTop: 30, textAlign: "center", fontSize: 36, letterSpacing: 4, color: C.gold }}>
              {"★".repeat(rating)}
              <Text style={{ color: "rgba(254,249,244,0.25)" }}>{"★".repeat(5 - rating)}</Text>
            </Text>
          )}
        </>
      )}
      {longest && (
        <Text
          style={{
            marginTop: "auto",
            borderTopWidth: 1,
            borderTopColor: "rgba(254,249,244,0.25)",
            paddingTop: 22,
            fontFamily: fonts.sans,
            fontSize: 22,
            lineHeight: 33,
            color: "rgba(254,249,244,0.85)",
          }}
        >
          {t("recap.story.book.longest", { title: longest.title, pages: longest.pages.toLocaleString(locale) })}
        </Text>
      )}
      <Footer {...props} dark />
    </Card>
  );
}

/** Kartta 8 satırdan uzun alıntı "…" ile kesilir. */
export const LONG_QUOTE = 200;
const LINE = 52;

export function QuoteCard(props: CardProps & { quote: RecapQuote }) {
  const { recap, t, locale, quote } = props;
  return (
    <Card background={C.paper}>
      <Eyebrow color={C.ochre} locale={locale}>
        {t("recap.card.quoteEyebrow")}
      </Eyebrow>
      <View
        style={{
          marginTop: 36,
          flex: 1,
          borderRadius: 8,
          backgroundColor: "#fffdf7",
          borderLeftWidth: 3,
          borderLeftColor: "rgba(178,125,120,0.6)",
          paddingTop: 44,
          paddingRight: 34,
          paddingBottom: 32,
          paddingLeft: 40,
          overflow: "hidden",
          shadowColor: C.wine,
          shadowOpacity: 0.12,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 14 },
        }}
      >
        {/* Çizgili defter sayfası */}
        {Array.from({ length: 12 }, (_, i) => (
          <View key={i} style={{ position: "absolute", left: 0, right: 0, top: 44 + (i + 1) * LINE - 8, height: 1, backgroundColor: "rgba(90,33,52,0.14)" }} />
        ))}
        <Text numberOfLines={8} style={{ fontFamily: fonts.hand, fontSize: quote.text.length > 160 ? 30 : 37, lineHeight: LINE, color: C.burgundy }}>
          “{quote.text}”
        </Text>
        <View style={{ marginTop: "auto", paddingTop: 24, gap: 4, backgroundColor: "#fffdf7" }}>
          <Text numberOfLines={1} style={{ fontFamily: fonts.serif, fontSize: 24, color: C.wine }}>
            {quote.book.title}
          </Text>
          <Text numberOfLines={1} style={{ fontFamily: fonts.sans, fontSize: 18, color: C.mutedInk }}>
            {quote.book.author}
            {quote.page ? ` · ${t("recap.card.page", { page: quote.page })}` : ""}
          </Text>
        </View>
      </View>
      <Text style={{ marginTop: 22, fontFamily: fonts.sans, fontSize: 20, color: C.mutedInk }}>{tp(t, "recap.story.quote.count", recap.quoteCount)}</Text>
      <Footer {...props} />
    </Card>
  );
}

export function FinalCard(props: CardProps & { nextGoal: number | null }) {
  const { recap, t, locale, nextGoal } = props;
  const avg = recap.books.length ? Math.round(recap.pages / recap.books.length) : 0;
  const stats = [
    { value: recap.books.length.toLocaleString(locale), label: t("recap.story.final.books") },
    { value: recap.pages.toLocaleString(locale), label: t("recap.story.final.pages") },
    { value: recap.quoteCount.toLocaleString(locale), label: t("recap.story.final.quotes") },
    { value: avg.toLocaleString(locale), label: t("recap.story.final.avg") },
  ];
  return (
    <Card background={C.wine}>
      <Eyebrow color={C.gold} locale={locale}>
        {t("recap.story.final.eyebrow")}
      </Eyebrow>
      <Text style={{ marginTop: 24, fontFamily: fonts.serif, fontSize: 76, lineHeight: 78, color: C.cream }}>
        {nextGoal ? tp(t, "recap.story.final.goal", nextGoal, { year: recap.year + 1 }) : t("recap.story.final.noGoal", { year: recap.year + 1 })}
      </Text>
      <Text style={{ marginTop: 22, fontFamily: fonts.sans, fontSize: 22, lineHeight: 33, color: C.creamSoft }}>
        {nextGoal ? t("recap.story.final.goalBody") : t("recap.story.final.noGoalBody")}
      </Text>
      <View style={{ marginTop: 44, flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
        {stats.map((s) => (
          <View key={s.label} style={{ width: (BASE_W - 104 - 14) / 2, borderRadius: 20, backgroundColor: "rgba(254,249,244,0.08)", paddingVertical: 20, paddingHorizontal: 22 }}>
            <Text adjustsFontSizeToFit numberOfLines={1} style={{ fontFamily: fonts.serif, fontSize: 44, lineHeight: 48, color: C.cream }}>
              {s.value}
            </Text>
            <Text style={{ marginTop: 8, fontFamily: fonts.sans, fontSize: 17, color: "rgba(254,249,244,0.75)" }}>{s.label}</Text>
          </View>
        ))}
      </View>
      <Footer {...props} dark right="myshelfie.space" />
    </Card>
  );
}
