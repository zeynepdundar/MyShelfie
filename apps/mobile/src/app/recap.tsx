import Ionicons from "@expo/vector-icons/Ionicons";
import type { ReadingGoal } from "@shelfie/types";
import * as Sharing from "expo-sharing";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { captureRef } from "react-native-view-shot";

import { Button } from "@/components/Button";
import { ModalHeader } from "@/components/ModalHeader";
import { BookTree } from "@/components/recap/BookTree";
import { LONG_QUOTE, QuoteCard, ShelfCard, StatsCard } from "@/components/recap/RecapCards";
import { Txt } from "@/components/Txt";
import { useI18n } from "@/i18n";
import { apiFetch } from "@/lib/api";
import { buildRecap } from "@/lib/recap";
import { useBooks } from "@/providers/BooksProvider";
import { colors, fonts, radius } from "@/theme";

/** Başlık ve alttaki düğmeler için ayrılan yükseklik; kart kalan alana sığar. */
const CHROME = 290;

/**
 * Yıl özeti: iki paylaşılabilir kart (Raf; Alıntı + gelecek yıl hedefi).
 * Kartlar yatay kaydırılır; "Paylaş" görünen kartı 1080×1920 PNG olarak
 * telefonun paylaşım menüsüne verir (Instagram hikâyesi boyutu).
 */
export default function RecapScreen() {
  const { t, locale } = useI18n();
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const params = useLocalSearchParams<{ year?: string }>();
  const { books } = useBooks();

  const now = new Date();
  // Ocak'ta varsayılan geçen yıl (özet sezonu), diğer aylarda bu yıl
  const defaultYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
  const year = Number(params.year) || defaultYear;
  const recap = useMemo(() => buildRecap(books, year), [books, year]);

  const [nextGoal, setNextGoal] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [sharing, setSharing] = useState(false);
  const shelfRef = useRef<View>(null);
  const quoteRef = useRef<View>(null);
  const statsRef = useRef<View>(null);

  const quotes = recap.quotes;
  const quote = quotes[Math.min(quoteIndex, Math.max(quotes.length - 1, 0))] ?? null;
  const stepQuote = (dir: 1 | -1) => setQuoteIndex((i) => (i + dir + quotes.length) % quotes.length);

  const cardW = Math.min(screenW - 48, (screenH - insets.top - insets.bottom - CHROME) * (9 / 16));

  useEffect(() => {
    let cancelled = false;
    apiFetch<ReadingGoal>(`/api/goals/${year + 1}`)
      .then((goal) => !cancelled && setNextGoal(goal.targetBooks))
      .catch(() => !cancelled && setNextGoal(null));
    return () => {
      cancelled = true;
    };
  }, [year]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setPage(Math.round(e.nativeEvent.contentOffset.x / screenW));
  };

  const share = async () => {
    const node = [shelfRef, quoteRef, statsRef][page]?.current;
    if (!node) return;
    if (!(await Sharing.isAvailableAsync())) {
      Alert.alert(t("recap.shareUnavailable"));
      return;
    }
    setSharing(true);
    try {
      const uri = await captureRef(node, { format: "png", quality: 1, width: 1080, height: 1920, result: "tmpfile" });
      await Sharing.shareAsync(uri, { mimeType: "image/png", UTI: "public.png", dialogTitle: t("recap.title", { year }) });
    } catch (error) {
      console.warn("[recap] share", error);
      Alert.alert(t("recap.shareError"));
    } finally {
      setSharing(false);
    }
  };

  const cards = [
    { key: "shelf", label: t("recap.shelfLabel"), node: <ShelfCard ref={shelfRef} recap={recap} t={t} locale={locale} width={cardW} /> },
    {
      key: "quote",
      label: t("recap.quoteLabel"),
      node: <QuoteCard ref={quoteRef} recap={recap} quote={quote} nextGoal={nextGoal} t={t} locale={locale} width={cardW} />,
    },
    { key: "numbers", label: t("recap.statsLabel"), node: <StatsCard ref={statsRef} recap={recap} t={t} locale={locale} width={cardW} /> },
  ];

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.header}>
        <ModalHeader title={t("recap.title", { year })} subtitle={recap.books.length ? t("recap.subtitle") : undefined} />
      </View>

      {recap.books.length === 0 ? (
        <View style={styles.empty}>
          <BookTree size={88} />
          <Txt variant="heading" style={styles.center}>
            {t("recap.emptyTitle", { year })}
          </Txt>
          <Txt variant="caption" style={styles.center}>
            {t("recap.emptyBody")}
          </Txt>
        </View>
      ) : (
        <>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onScroll}
            style={styles.pager}
          >
            {cards.map((card) => (
              <View key={card.key} style={[styles.page, { width: screenW }]}>
                <View style={[styles.cardShadow, { borderRadius: 18 * (cardW / 360) }]}>
                  <View style={{ borderRadius: 18 * (cardW / 360), overflow: "hidden" }}>{card.node}</View>
                </View>
              </View>
            ))}
          </ScrollView>

          <View style={styles.controls}>
            <View style={styles.dots}>
              {cards.map((card, i) => (
                <View key={card.key} style={[styles.dot, i === page && styles.dotOn]} />
              ))}
              <Txt variant="caption" style={styles.pageLabel}>
                {cards[page]?.label}
              </Txt>
            </View>

            {/* Alıntı kartında birden fazla alıntı varsa: ‹ 2 / 5 › (paylaşılan görselde yer almaz) */}
            <View style={styles.pickerSlot}>
              {page === 1 && quotes.length > 1 ? (
                <>
                  <View style={styles.picker}>
                    <PickerButton icon="chevron-back" label={t("recap.prevQuote")} onPress={() => stepQuote(-1)} />
                    <Txt style={styles.pickerCount}>
                      {quoteIndex + 1} / {quotes.length}
                    </Txt>
                    <PickerButton icon="chevron-forward" label={t("recap.nextQuote")} onPress={() => stepQuote(1)} />
                  </View>
                  {quote && quote.text.length > LONG_QUOTE ? <Txt variant="caption">{t("recap.longQuote")}</Txt> : null}
                </>
              ) : null}
            </View>

            <Button
              title={sharing ? t("recap.sharing") : t("recap.share")}
              icon="share-outline"
              loading={sharing}
              disabled={sharing}
              onPress={() => void share()}
              style={styles.shareButton}
            />
          </View>
        </>
      )}
    </View>
  );
}

function PickerButton({ icon, label, onPress }: { icon: "chevron-back" | "chevron-forward"; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.pickerButton, pressed && { opacity: 0.6 }]}
    >
      <Ionicons name={icon} size={18} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 8 },
  center: { textAlign: "center" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 32, paddingBottom: 80 },
  pager: { flexGrow: 0, marginTop: 12 },
  page: { alignItems: "center", paddingVertical: 12 },
  cardShadow: {
    backgroundColor: "#fef9f4",
    shadowColor: "#5a2134",
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  controls: { flex: 1, alignItems: "center", justifyContent: "flex-end", gap: 10, paddingHorizontal: 20 },
  dots: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.sand },
  dotOn: { backgroundColor: colors.burgundy, width: 18 },
  pageLabel: { marginLeft: 6 },
  pickerSlot: { minHeight: 40, alignItems: "center", justifyContent: "center", gap: 2 },
  picker: { flexDirection: "row", alignItems: "center", gap: 10 },
  pickerButton: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.edge,
    backgroundColor: colors.glass,
    alignItems: "center",
    justifyContent: "center",
  },
  pickerCount: { fontFamily: fonts.sansSemiBold, fontSize: 14, minWidth: 48, textAlign: "center", fontVariant: ["tabular-nums"] },
  shareButton: { alignSelf: "stretch" },
});
