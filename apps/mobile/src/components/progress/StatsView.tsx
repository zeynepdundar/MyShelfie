import type { Book } from "@shelfie/types";
import { router } from "expo-router";
import { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Glass } from "@/components/Glass";
import { Txt } from "@/components/Txt";
import { useI18n } from "@/i18n";
import { buildRecap } from "@/lib/recap";
import { colors, fonts, radius } from "@/theme";

const BAR_MAX = 84;

/** Ay adları kullanıcının dilinde; grafik etiketi baş harf. */
function monthNames(locale: string) {
  return Array.from({ length: 12 }, (_, i) =>
    new Date(2026, i, 1).toLocaleDateString(locale, { month: "long" }),
  );
}

/**
 * İlerleme › İstatistik: seçili yılın sayıları, ay ay grafik, en uzun ve
 * en yüksek puanlı kitap. Hesap yıl özetiyle aynı (lib/recap).
 */
export function StatsView({ books, year }: { books: Book[]; year: number }) {
  const { t, locale } = useI18n();
  const recap = useMemo(() => buildRecap(books, year), [books, year]);
  const names = useMemo(() => monthNames(locale), [locale]);

  if (recap.books.length === 0) {
    return (
      <Glass style={styles.empty}>
        <Txt variant="heading" style={styles.center}>
          {t("stats.emptyTitle", { year })}
        </Txt>
        <Txt variant="caption" style={styles.center}>
          {t("stats.emptyBody")}
        </Txt>
      </Glass>
    );
  }

  const max = Math.max(...recap.months);
  const busiest = names[recap.months.indexOf(max)];
  const rating = recap.topRated?.rating ?? 0;

  return (
    <>
      <View style={styles.tiles}>
        <View style={[styles.tile, styles.tileDark]}>
          <Txt style={[styles.tileValue, styles.tileValueDark]}>
            {recap.books.length}
          </Txt>
          <Txt style={[styles.tileLabel, styles.tileLabelDark]}>
            {t("stats.books")}
          </Txt>
        </View>
        <View style={styles.tile}>
          <Txt adjustsFontSizeToFit numberOfLines={1} style={styles.tileValue}>
            {recap.pages.toLocaleString(locale)}
          </Txt>
          <Txt style={styles.tileLabel}>{t("stats.pages")}</Txt>
        </View>
        <View style={styles.tile}>
          <Txt style={styles.tileValue}>{recap.quoteCount}</Txt>
          <Txt style={styles.tileLabel}>{t("stats.quotes")}</Txt>
        </View>
      </View>

      <Glass style={styles.chartCard}>
        <View style={styles.chartHead}>
          <Txt style={styles.label}>
            {t("stats.months").toLocaleUpperCase(locale)}
          </Txt>
          <Txt variant="caption">
            {t("stats.busiest")} <Txt style={styles.busiest}>{busiest}</Txt>
          </Txt>
        </View>
        <View
          style={styles.bars}
          accessible
          accessibilityLabel={recap.months
            .map((n, i) => `${names[i]} ${n}`)
            .join(", ")}
        >
          {recap.months.map((n, i) => (
            <View key={i} style={styles.barCol}>
              {n > 0 && <Txt style={styles.barValue}>{n}</Txt>}
              <View
                style={[
                  styles.bar,
                  {
                    height:
                      n === 0
                        ? 4
                        : Math.max(8, Math.round((n / max) * BAR_MAX)),
                    backgroundColor:
                      n === max
                        ? colors.burgundy
                        : n === 0
                          ? colors.edge
                          : colors.yellow400,
                  },
                ]}
              />
              <Txt style={styles.barLabel}>
                {names[i].charAt(0).toLocaleUpperCase(locale)}
              </Txt>
            </View>
          ))}
        </View>
      </Glass>

      {(recap.longest || recap.topRated) && (
        <View style={styles.books}>
          {recap.longest && (
            <BookTile
              label={t("stats.longest").toLocaleUpperCase(locale)}
              book={recap.longest}
              detail={t("stats.pageCount", {
                pages: recap.longest.pages.toLocaleString(locale),
              })}
            />
          )}
          {recap.topRated && (
            <BookTile
              label={t("stats.topRated").toLocaleUpperCase(locale)}
              book={recap.topRated}
              detail={"★".repeat(rating) + "☆".repeat(5 - rating)}
              gold
            />
          )}
        </View>
      )}
    </>
  );
}

function BookTile({
  label,
  book,
  detail,
  gold,
}: {
  label: string;
  book: Book;
  detail: string;
  gold?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/book/${book.id}`)}
      style={({ pressed }) => [styles.bookTile, pressed && { opacity: 0.8 }]}
    >
      <Txt style={styles.label}>{label}</Txt>
      <Txt numberOfLines={2} style={styles.bookTitle}>
        {book.title}
      </Txt>
      <Txt style={[styles.bookDetail, gold && styles.bookDetailGold]}>
        {detail}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: "center" },
  empty: { alignItems: "center", gap: 6, paddingVertical: 28 },

  tiles: { flexDirection: "row", gap: 8 },
  tile: {
    flex: 1,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.edge,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 12,
    gap: 4,
  },
  tileDark: { backgroundColor: colors.burgundy, borderColor: colors.burgundy },
  tileValue: {
    fontFamily: fonts.serif,
    fontSize: 28,
    lineHeight: 32,
    color: colors.burgundy,
  },
  tileValueDark: { color: colors.textOnDark },
  tileLabel: { fontFamily: fonts.sans, fontSize: 12, color: colors.textMuted },
  tileLabelDark: { color: "rgba(254, 249, 244, 0.75)" },

  label: {
    fontFamily: fonts.sans,
    fontSize: 11,
    letterSpacing: 1.6,
    color: "#8a6a2f",
  },
  chartCard: { paddingBottom: 12 },
  chartHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: 12,
  },
  busiest: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 13,
    color: colors.burgundy,
  },
  bars: {
    marginTop: 14,
    height: BAR_MAX + 38,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 7,
  },
  barCol: { flex: 1, alignItems: "center", gap: 4 },
  barValue: {
    fontFamily: fonts.sansMedium,
    fontSize: 10,
    color: colors.textMuted,
  },
  bar: {
    width: "100%",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  barLabel: { fontFamily: fonts.sans, fontSize: 10, color: colors.textMuted },

  books: { flexDirection: "row", gap: 8 },
  bookTile: {
    flex: 1,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.edge,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 4,
  },
  bookTitle: {
    fontFamily: fonts.serifRegular,
    fontSize: 16,
    lineHeight: 21,
    color: colors.text,
  },
  bookDetail: { fontFamily: fonts.sans, fontSize: 12, color: colors.textMuted },
  bookDetailGold: { color: "#8a6a2f", letterSpacing: 1 },
});
