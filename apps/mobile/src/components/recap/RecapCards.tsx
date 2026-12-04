import type { Book } from "@shelfie/types";
import { forwardRef } from "react";
import { StyleSheet, Text, View, type TextStyle } from "react-native";

import { BookTree } from "@/components/recap/BookTree";
import type { MessageKey } from "@/i18n";
import type { Recap, RecapQuote } from "@/lib/recap";
import { fonts } from "@/theme";

/* ============================================================================
   Yıl özeti kartları (web › components/pages/recap-page ile aynı tasarım).
   Web 540×960 çizer; burada 9:16 kart ekran genişliğine göre çizilir ve
   tüm ölçüler `k` ile ölçeklenir. Paylaşılan görsel 1080×1920 alınır.
   ========================================================================== */

/** Web kartının genişliği: ölçüler bu genişliğe göre yazıldı. */
export const BASE_W = 540;
export const BASE_H = 960;

type T = (key: MessageKey, params?: Record<string, string | number>) => string;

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

/**
 * Kitap kimliğinden sabit sayı: her kitap hep aynı renk ve boyda çizilir.
 * Web ile aynı sonucu verir; dizgi yayma ([...text]) yerine düz döngü, çünkü
 * mobil derlemede yayma her kitaba aynı değeri verip rafı tek renk yapıyordu.
 */
function hash(text: string) {
  let h = 7;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

/** Tekil/çoğul: count 1 ise "<key>One". */
const tp = (t: T, key: string, count: number, params: Record<string, string | number> = {}) =>
  t((count === 1 ? `${key}One` : key) as MessageKey, { count, ...params });

interface CardProps {
  recap: Recap;
  t: T;
  locale: string;
  /** Kart genişliği (dp); yükseklik 16:9 oranından. */
  width: number;
}

function Brand({ k, dark }: { k: number; dark?: boolean }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 * k }}>
      <BookTree size={30 * k} simple />
      <Text style={{ fontFamily: fonts.serifItalic, fontSize: 18 * k, color: dark ? "#fef9f4" : "#5a2134" }}>MyShelfie</Text>
    </View>
  );
}

function Spine({ book, k }: { book: Book; k: number }) {
  const h = hash(book.id);
  const color = SPINE_COLORS[h % SPINE_COLORS.length];
  const height = Math.min(150 + ((h >>> 4) % 50) + Math.min(book.pages, 800) / 40, 210) * k;
  const width = (30 + ((h >>> 9) % 14) + Math.min(book.pages, 900) / 60) * k;
  const label = height * 0.88;
  return (
    <View
      style={{
        width,
        height,
        backgroundColor: color.bg,
        borderTopLeftRadius: 3 * k,
        borderTopRightRadius: 3 * k,
        overflow: "hidden",
        borderRightWidth: 3 * k,
        borderRightColor: "rgba(0,0,0,0.18)",
      }}
    >
      {/* Sırt yazısı: aşağıdan yukarı okunur (web › writing-mode + rotate 180) */}
      <View
        style={{
          position: "absolute",
          width: label,
          height: width,
          left: (width - label) / 2 - 1.5 * k,
          top: (height - width) / 2,
          justifyContent: "center",
          transform: [{ rotate: "-90deg" }],
        }}
      >
        <Text numberOfLines={1} style={{ fontFamily: fonts.serifRegular, fontSize: 11 * k, color: color.fg, textAlign: "center" }}>
          {book.title}
        </Text>
      </View>
    </View>
  );
}

export const ShelfCard = forwardRef<View, CardProps>(function ShelfCard({ recap, t, locale, width }, ref) {
  const k = width / BASE_W;
  // Rafa en fazla 9 kitap sığar; fazlası "+N"
  const shown = recap.books.slice(-9);
  const extra = recap.books.length - shown.length;
  const label: TextStyle = { fontFamily: fonts.sans, fontSize: 11 * k, letterSpacing: 1.8 * k, color: "rgba(254,249,244,0.6)" };

  return (
    <View
      ref={ref}
      collapsable={false}
      style={[styles.card, { width, height: width * (BASE_H / BASE_W), backgroundColor: "#5a2134", paddingTop: 56 * k, paddingHorizontal: 44 * k, paddingBottom: 40 * k }]}
    >
      <Brand k={k} dark />
      <Text style={{ marginTop: 64 * k, fontFamily: fonts.sansSemiBold, fontSize: 13 * k, letterSpacing: 2.9 * k, color: "#e6bb61" }}>
        {t("recap.card.eyebrow", { year: recap.year }).toLocaleUpperCase(locale)}
      </Text>
      <Text style={{ marginTop: 14 * k, fontFamily: fonts.serif, fontSize: 96 * k, lineHeight: 100 * k, letterSpacing: -2 * k, color: "#fef9f4" }}>
        {tp(t, "recap.card.books", recap.books.length)}
      </Text>
      <Text style={{ marginTop: 14 * k, fontFamily: fonts.serifItalic, fontSize: 26 * k, color: "rgba(254,249,244,0.82)" }}>
        {t("recap.card.pages", { pages: recap.pages.toLocaleString(locale) })}
      </Text>

      <View style={{ marginTop: "auto" }}>
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 6 * k, paddingHorizontal: 14 * k }}>
          {shown.map((book) => (
            <Spine key={book.id} book={book} k={k} />
          ))}
          {extra > 0 && (
            <Text style={{ fontFamily: fonts.serifRegular, fontSize: 22 * k, color: "#e6bb61", paddingBottom: 10 * k, paddingLeft: 4 * k }}>
              +{extra}
            </Text>
          )}
        </View>
        {/* Raf tahtası */}
        <View style={{ height: 14 * k, borderRadius: 2 * k, backgroundColor: "#a0704a", borderBottomWidth: 5 * k, borderBottomColor: "#6b4528" }} />
      </View>

      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 16 * k, marginTop: 40 * k }}>
        {recap.favorite ? (
          <View style={{ gap: 4 * k, flexShrink: 1 }}>
            <Text style={label}>{t("recap.card.favorite").toLocaleUpperCase(locale)}</Text>
            <Text numberOfLines={1} style={{ fontFamily: fonts.serifRegular, fontSize: 18 * k, color: "#fef9f4" }}>
              {recap.favorite.title}
            </Text>
          </View>
        ) : (
          <View />
        )}
        {recap.quoteCount > 0 && (
          <View style={{ gap: 4 * k, alignItems: "flex-end" }}>
            <Text style={label}>{t("recap.card.quotes").toLocaleUpperCase(locale)}</Text>
            <Text style={{ fontFamily: fonts.serifRegular, fontSize: 18 * k, color: "#fef9f4" }}>
              {tp(t, "recap.card.quoteCount", recap.quoteCount)}
            </Text>
          </View>
        )}
      </View>
      <Text style={{ marginTop: 34 * k, textAlign: "center", fontFamily: fonts.sans, fontSize: 13 * k, letterSpacing: 1 * k, color: "#e6bb61" }}>
        @myshelfie.space
      </Text>
    </View>
  );
});

/** Kartta 6 satırdan uzun alıntı "…" ile kesilir. */
export const LONG_QUOTE = 200;
const LINE = 40;

export const QuoteCard = forwardRef<View, CardProps & { quote: RecapQuote | null; nextGoal: number | null }>(
  function QuoteCard({ recap, quote, nextGoal, t, locale, width }, ref) {
    const k = width / BASE_W;
    const small = (quote?.text.length ?? 0) > 180;

    return (
      <View
        ref={ref}
        collapsable={false}
        style={[styles.card, { width, height: width * (BASE_H / BASE_W), backgroundColor: "#fef9f4", paddingTop: 56 * k, paddingHorizontal: 44 * k, paddingBottom: 40 * k }]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Brand k={k} />
          <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 13 * k, letterSpacing: 2.3 * k, color: "#8a6a2f" }}>{recap.year}</Text>
        </View>

        <Text style={{ marginTop: 44 * k, fontFamily: fonts.sansSemiBold, fontSize: 13 * k, letterSpacing: 2.9 * k, color: "#8a6a2f" }}>
          {t("recap.card.quoteEyebrow").toLocaleUpperCase(locale)}
        </Text>
        <Text style={{ marginTop: 12 * k, fontFamily: fonts.serif, fontSize: 40 * k, lineHeight: 44 * k, color: "#5a2134" }}>
          {t("recap.card.quoteTitle")}
        </Text>

        {quote ? (
          <View style={{ marginTop: 40 * k, marginHorizontal: 6 * k, transform: [{ rotate: "-1.6deg" }] }}>
            <View
              style={{
                backgroundColor: "#fffcf7",
                borderWidth: 1,
                borderColor: "#e9dfd2",
                paddingTop: 40 * k,
                paddingRight: 30 * k,
                paddingBottom: 30 * k,
                paddingLeft: 62 * k,
                overflow: "hidden",
                shadowColor: "#5a2134",
                shadowOpacity: 0.14,
                shadowRadius: 15 * k,
                shadowOffset: { width: 0, height: 14 * k },
              }}
            >
              {/* Çizgili defter sayfası ve kırmızı kenar çizgisi */}
              {Array.from({ length: 10 }, (_, i) => (
                <View key={i} style={{ position: "absolute", left: 0, right: 0, top: (40 + 30 + i * LINE) * k, height: 1, backgroundColor: "#e9dfd2" }} />
              ))}
              <View style={{ position: "absolute", top: 0, bottom: 0, left: 44 * k, width: 1, backgroundColor: "rgba(190,138,155,0.7)" }} />
              <Text
                numberOfLines={6}
                style={{ fontFamily: fonts.hand, fontSize: (small ? 21 : 27) * k, lineHeight: LINE * k, color: "#5a2134" }}
              >
                “{quote.text}”
              </Text>
              <View style={{ marginTop: 24 * k, gap: 2 * k, backgroundColor: "#fffcf7" }}>
                <Text numberOfLines={1} style={{ fontFamily: fonts.serif, fontSize: 18 * k, color: "#2b1e1a" }}>
                  {quote.book.title}
                </Text>
                <Text numberOfLines={1} style={{ fontFamily: fonts.sans, fontSize: 14 * k, color: "#6b5a52" }}>
                  {quote.book.author}
                  {quote.page ? ` · ${t("recap.card.page", { page: quote.page })}` : ""}
                </Text>
              </View>
            </View>
            {/* Bant */}
            <View
              style={{
                position: "absolute",
                top: -16 * k,
                left: "50%",
                width: 120 * k,
                height: 30 * k,
                marginLeft: -60 * k,
                backgroundColor: "rgba(230,187,97,0.55)",
                transform: [{ rotate: "3deg" }],
              }}
            />
          </View>
        ) : (
          <Text style={{ marginTop: 40 * k, fontFamily: fonts.serifItalic, fontSize: 24 * k, color: "#6b5a52" }}>{t("recap.card.noQuote")}</Text>
        )}

        <View style={{ marginTop: "auto", flexDirection: "row", gap: 12 * k, borderTopWidth: 1, borderTopColor: "#e9dfd2", paddingTop: 24 * k }}>
          {[
            { value: String(recap.books.length), label: t("recap.card.statBooks") },
            { value: String(recap.quoteCount), label: t("recap.card.statQuotes") },
            { value: recap.pages.toLocaleString(locale), label: t("recap.card.statPages") },
          ].map((stat) => (
            <View key={stat.label} style={{ flex: 1, gap: 4 * k }}>
              <Text style={{ fontFamily: fonts.serif, fontSize: 34 * k, color: "#5a2134" }}>{stat.value}</Text>
              <Text style={{ fontFamily: fonts.sans, fontSize: 13 * k, color: "#6b5a52" }}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {nextGoal ? (
          <View
            style={{
              marginTop: 22 * k,
              backgroundColor: "#5a2134",
              borderRadius: 16 * k,
              paddingVertical: 16 * k,
              paddingHorizontal: 20 * k,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16 * k,
            }}
          >
            <View style={{ gap: 2 * k }}>
              <Text style={{ fontFamily: fonts.sans, fontSize: 11 * k, letterSpacing: 1.8 * k, color: "#e6bb61" }}>
                {t("recap.card.goalEyebrow", { year: recap.year + 1 }).toLocaleUpperCase(locale)}
              </Text>
              <Text style={{ fontFamily: fonts.serifRegular, fontSize: 22 * k, color: "#fef9f4" }}>{tp(t, "recap.card.books", nextGoal)}</Text>
            </View>
            <Text style={{ flexShrink: 1, textAlign: "right", fontFamily: fonts.serifItalic, fontSize: 15 * k, color: "rgba(254,249,244,0.8)" }}>
              {t("recap.card.goalAsk")}
            </Text>
          </View>
        ) : null}

        <Text style={{ marginTop: 22 * k, textAlign: "center", fontFamily: fonts.sans, fontSize: 13 * k, letterSpacing: 1 * k, color: "#5a2134" }}>
          @myshelfie.space
        </Text>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  card: { overflow: "hidden" },
});

/** Ay adları kullanıcının dilinde; grafik etiketi baş harf (Hermes'te "narrow" her sürümde yok). */
function monthNames(locale: string) {
  return Array.from({ length: 12 }, (_, i) => new Date(2026, i, 1).toLocaleDateString(locale, { month: "long" }));
}

const BAR_MAX = 96;

export const StatsCard = forwardRef<View, CardProps>(function StatsCard({ recap, t, locale, width }, ref) {
  const k = width / BASE_W;
  const max = Math.max(...recap.months);
  const names = monthNames(locale);
  const busiest = max > 0 ? names[recap.months.indexOf(max)] : null;
  const label: TextStyle = { fontFamily: fonts.sans, fontSize: 11 * k, letterSpacing: 1.8 * k, color: "#8a6a2f" };
  const tile = {
    backgroundColor: "#fffcf7",
    borderWidth: 1,
    borderColor: "#e9dfd2",
    borderRadius: 18 * k,
    paddingVertical: 18 * k,
    paddingHorizontal: 20 * k,
    gap: 6 * k,
  } as const;
  const half = { width: (width - 88 * k - 12 * k) / 2 };
  const bookName: TextStyle = { fontFamily: fonts.serifRegular, fontSize: 18 * k, lineHeight: 22 * k, color: "#2b1e1a" };
  const rating = recap.topRated?.rating ?? 0;

  return (
    <View
      ref={ref}
      collapsable={false}
      style={[styles.card, { width, height: width * (BASE_H / BASE_W), backgroundColor: "#f6eee3", paddingTop: 56 * k, paddingHorizontal: 44 * k, paddingBottom: 40 * k }]}
    >
      <Brand k={k} />
      <Text style={{ marginTop: 52 * k, fontFamily: fonts.serif, fontSize: 50 * k, lineHeight: 52 * k, color: "#5a2134" }}>
        {t("recap.card.statsYear", { year: recap.year })}
        {"\n"}
        <Text style={{ fontFamily: fonts.serifItalic }}>{t("recap.card.statsTitle")}</Text>
      </Text>

      <View style={{ marginTop: 36 * k, flexDirection: "row", flexWrap: "wrap", gap: 12 * k }}>
        <View style={[tile, half, { backgroundColor: "#5a2134", borderWidth: 0, paddingTop: 20 * k }]}>
          <Text style={{ fontFamily: fonts.serif, fontSize: 52 * k, lineHeight: 56 * k, color: "#fef9f4" }}>{recap.books.length}</Text>
          <Text style={{ fontFamily: fonts.sans, fontSize: 13 * k, color: "rgba(254,249,244,0.75)" }}>{t("recap.card.statBooks")}</Text>
        </View>
        <View style={[tile, half, { paddingTop: 20 * k }]}>
          <Text adjustsFontSizeToFit numberOfLines={1} style={{ fontFamily: fonts.serif, fontSize: 52 * k, lineHeight: 56 * k, color: "#5a2134" }}>
            {recap.pages.toLocaleString(locale)}
          </Text>
          <Text style={{ fontFamily: fonts.sans, fontSize: 13 * k, color: "#6b5a52" }}>{t("recap.card.statPages")}</Text>
        </View>
        {recap.longest && (
          <View style={[tile, half]}>
            <Text style={label}>{t("recap.card.longest").toLocaleUpperCase(locale)}</Text>
            <Text numberOfLines={1} style={bookName}>{recap.longest.title}</Text>
            <Text style={{ fontFamily: fonts.sans, fontSize: 13 * k, color: "#6b5a52" }}>
              {t("recap.card.pageCount", { pages: recap.longest.pages.toLocaleString(locale) })}
            </Text>
          </View>
        )}
        {recap.topRated && (
          <View style={[tile, half]}>
            <Text style={label}>{t("recap.card.topRated").toLocaleUpperCase(locale)}</Text>
            <Text numberOfLines={1} style={bookName}>{recap.topRated.title}</Text>
            <Text style={{ fontFamily: fonts.sans, fontSize: 13 * k, letterSpacing: 1.3 * k, color: "#8a6a2f" }}>
              {"★".repeat(rating)}
              <Text style={{ color: "#e9dfd2" }}>{"★".repeat(5 - rating)}</Text>
            </Text>
          </View>
        )}
      </View>

      <View style={[tile, { marginTop: 14 * k, paddingTop: 20 * k, paddingBottom: 16 * k, gap: 0 }]}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 12 * k }}>
          <Text style={label}>{t("recap.card.months").toLocaleUpperCase(locale)}</Text>
          {busiest && (
            <Text style={{ fontFamily: fonts.sans, fontSize: 13 * k, color: "#6b5a52" }}>
              {t("recap.card.busiest")} <Text style={{ fontFamily: fonts.sansSemiBold, color: "#5a2134" }}>{busiest}</Text>
            </Text>
          )}
        </View>
        <View style={{ marginTop: 16 * k, height: 120 * k, flexDirection: "row", alignItems: "flex-end", gap: 8 * k }}>
          {recap.months.map((n, i) => (
            <View key={i} style={{ flex: 1, alignItems: "center", gap: 6 * k }}>
              <View
                style={{
                  width: "100%",
                  height: (n === 0 ? 4 : Math.round((n / max) * BAR_MAX)) * k,
                  backgroundColor: n === max ? "#5a2134" : n === 0 ? "#e9dfd2" : "#e6bb61",
                  borderTopLeftRadius: 4 * k,
                  borderTopRightRadius: 4 * k,
                  borderBottomLeftRadius: 2 * k,
                  borderBottomRightRadius: 2 * k,
                }}
              />
              <Text style={{ fontFamily: fonts.sans, fontSize: 10 * k, color: "#6b5a52" }}>
                {names[i].charAt(0).toLocaleUpperCase(locale)}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <Text style={{ marginTop: "auto", textAlign: "center", fontFamily: fonts.sans, fontSize: 13 * k, letterSpacing: 1 * k, color: "#5a2134" }}>
        @myshelfie.space
      </Text>
    </View>
  );
});
