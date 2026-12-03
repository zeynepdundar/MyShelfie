import Ionicons from "@expo/vector-icons/Ionicons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Book } from "@shelfie/types";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { BookTree } from "@/components/recap/BookTree";
import { Txt } from "@/components/Txt";
import { useI18n } from "@/i18n";
import { buildRecap, recapSeasonYear } from "@/lib/recap";
import { colors, fonts, radius } from "@/theme";

const dismissKey = (year: number) => `myshelfie.recapDismissed.${year}`;

/**
 * Hedef sekmesinin üstündeki yıl özeti girişi (web › Sidebar'daki ağaç kartı).
 * Yalnızca sezonda (1 Aralık – 15 Ocak) görünür; × ile o yıl için gizlenir.
 */
export function RecapEntry({ books }: { books: Book[] }) {
  const { t, locale } = useI18n();
  const year = recapSeasonYear();
  // Saklanan tercih okunana kadar gösterme: gizlenmiş kart bir an görünmesin
  const [dismissed, setDismissed] = useState<boolean | null>(null);
  const recap = useMemo(() => (year ? buildRecap(books, year) : null), [books, year]);

  useEffect(() => {
    if (!year) return;
    AsyncStorage.getItem(dismissKey(year))
      .then((value) => setDismissed(value === "1"))
      .catch(() => setDismissed(false));
  }, [year]);

  if (!year || !recap || dismissed !== false) return null;

  const dismiss = () => {
    setDismissed(true);
    AsyncStorage.setItem(dismissKey(year), "1").catch(() => undefined);
  };

  const count = recap.books.length;
  const empty = count === 0;
  const pages = recap.pages.toLocaleString(locale);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: "/recap", params: { year: String(year) } })}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
    >
      <BookTree size={58} />
      <View style={styles.body}>
        <Txt style={styles.title}>{t(empty ? "recap.entry.emptyTitle" : "recap.entry.title", { year })}</Txt>
        <Txt style={styles.summary}>
          {empty
            ? t("recap.entry.emptyBody")
            : t(count === 1 ? "recap.entry.summaryOne" : "recap.entry.summary", { books: count, pages })}
        </Txt>
        {!empty && (
          <View style={styles.cta}>
            <Txt style={styles.ctaText}>{t("recap.entry.cta")}</Txt>
            <Ionicons name="arrow-forward" size={14} color={colors.yellow400} />
          </View>
        )}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("recap.entry.dismiss")}
        hitSlop={10}
        onPress={dismiss}
        style={styles.close}
      >
        <Ionicons name="close" size={16} color={colors.textOnDarkMuted} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.burgundy,
    borderRadius: radius.lg,
    paddingVertical: 16,
    paddingLeft: 14,
    paddingRight: 36,
  },
  body: { flex: 1, gap: 3 },
  title: { fontFamily: fonts.serif, fontSize: 18, lineHeight: 23, color: colors.textOnDark },
  summary: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 18, color: colors.textOnDarkMuted },
  cta: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  ctaText: { fontFamily: fonts.sansSemiBold, fontSize: 13, color: colors.yellow400 },
  close: { position: "absolute", top: 10, right: 10, padding: 2 },
});
