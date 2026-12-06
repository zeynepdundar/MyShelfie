import Ionicons from "@expo/vector-icons/Ionicons";
import type { ReadingGoal } from "@shelfie/types";
import { setAudioModeAsync, useAudioPlayer } from "expo-audio";
import { router, useLocalSearchParams } from "expo-router";
import * as Sharing from "expo-sharing";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Alert, Animated, Easing, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { captureRef } from "react-native-view-shot";

import { BookTree } from "@/components/recap/BookTree";
import {
  BASE_H,
  BASE_W,
  BookCard,
  CardEntrance,
  FinalCard,
  IntroCard,
  LONG_QUOTE,
  MonthCard,
  QuoteCard,
  ScaledCard,
  ShelfCard,
} from "@/components/recap/RecapCards";
import { useI18n } from "@/i18n";
import { apiFetch } from "@/lib/api";
import { buildRecap } from "@/lib/recap";
import { useBooks } from "@/providers/BooksProvider";
import { fonts } from "@/theme";

type MultiShare = { open(options: { urls: string[]; type?: string; failOnCancel?: boolean }): Promise<unknown> };

/**
 * Birden çok görseli tek paylaşım menüsünde göndermek için react-native-share.
 * Native modül olduğu için Expo Go'da yoktur: yüklenemezse "Tümünü paylaş" görünmez.
 */
const multiShare: MultiShare | null = (() => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require("react-native-share") as { default: MultiShare }).default ?? null;
  } catch {
    return null;
  }
})();

/**
 * Arka plan müziği: "First Light Particles", Yoiyami (CC0, OpenGameArt).
 * 60 sn'ye kısaltılmış, başı ve sonu yumuşatılmış; döngüde çalar.
 */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const MUSIC = require("../../assets/audio/recap.m4a");

/** Bir kartın ekranda kalma süresi. */
const SLIDE_MS = 6000;
const INK = "#1c1214";
const CREAM = "#fef9f4";
const GOLD = "#e6bb61";
const WINE = "#3b1a24";

/**
 * Yıl özeti: hikâye oynatıcı (Instagram hikâyesi gibi, web ile aynı kartlar).
 * Üstte ilerleme çubukları; kartlar kendiliğinden ilerler, sağa/sola dokunarak
 * geçilir, basılı tutunca durur. "Bu anı paylaş" görünen kartı 1080×1920 PNG
 * olarak telefonun paylaşım menüsüne verir.
 */
export default function RecapScreen() {
  const { t, locale } = useI18n();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ year?: string }>();
  const { books } = useBooks();

  const now = new Date();
  // Ocak'ta varsayılan geçen yıl (özet sezonu), diğer aylarda bu yıl
  const defaultYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
  const year = Number(params.year) || defaultYear;
  const recap = useMemo(() => buildRecap(books, year), [books, year]);

  const [nextGoal, setNextGoal] = useState<number | null>(null);
  const [quoteIndex, setQuoteIndex] = useState(0);
  const quotes = recap.quotes;
  const quote = quotes[Math.min(quoteIndex, Math.max(quotes.length - 1, 0))] ?? null;
  const stepQuote = (dir: 1 | -1) => setQuoteIndex((i) => (i + dir + quotes.length) % quotes.length);

  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const cardRef = useRef<View>(null);
  /** "Tümünü paylaş" için kartlar görünen kartın arkasında çizilip tek tek yakalanır. */
  const [capturingAll, setCapturingAll] = useState(false);
  const captureRefs = useRef<Record<string, View | null>>({});
  const progress = useRef(new Animated.Value(0)).current;

  // Müzik "Özetini gör" ile başlar; telefon sessizdeyse çalmaz
  const player = useAudioPlayer(MUSIC);
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    player.loop = true;
    player.volume = 0.5;
    void setAudioModeAsync({ playsInSilentMode: false }).catch(() => undefined);
  }, [player]);

  const start = () => {
    if (!muted) player.play();
    go(1);
  };

  const toggleMute = () => {
    if (muted) {
      if (index > 0) player.play();
    } else {
      player.pause();
    }
    setMuted(!muted);
  };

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
  const slides: { key: string; node: ReactNode }[] = [
    { key: "intro", node: <IntroCard {...props} /> },
    { key: "shelf", node: <ShelfCard {...props} /> },
    { key: "month", node: <MonthCard {...props} /> },
    ...(recap.favorite || recap.longest ? [{ key: "book", node: <BookCard {...props} /> }] : []),
    ...(quote ? [{ key: "quote", node: <QuoteCard {...props} quote={quote} /> }] : []),
    { key: "final", node: <FinalCard {...props} nextGoal={nextGoal} /> },
  ];
  const count = slides.length;
  const current = slides[Math.min(index, count - 1)];
  const isFirst = index === 0;
  const isLast = index >= count - 1;

  const go = useCallback(
    (next: number) => {
      progress.stopAnimation();
      progress.setValue(0);
      setIndex(Math.max(0, Math.min(count - 1, next)));
    },
    [count, progress],
  );

  // Kendiliğinden ilerleme: giriş kartı düğmeyi bekler, son kartta durur,
  // basılı tutarken ve paylaşırken bekler; kaldığı yerden devam eder.
  const paused = held || sharing || capturingAll || isFirst || isLast;
  useEffect(() => {
    if (paused) {
      progress.stopAnimation();
      return;
    }
    let animation: Animated.CompositeAnimation | null = null;
    progress.stopAnimation((value) => {
      animation = Animated.timing(progress, {
        toValue: 1,
        duration: Math.max(0, (1 - value) * SLIDE_MS),
        easing: Easing.linear,
        useNativeDriver: false,
      });
      animation.start(({ finished }) => {
        if (finished) go(index + 1);
      });
    });
    return () => animation?.stop();
  }, [paused, index, progress, go]);

  const share = async () => {
    if (!cardRef.current) return;
    if (!(await Sharing.isAvailableAsync())) {
      Alert.alert(t("recap.shareUnavailable"));
      return;
    }
    setSharing(true);
    try {
      const uri = await captureRef(cardRef, { format: "png", quality: 1, width: 1080, height: 1920, result: "tmpfile" });
      await Sharing.shareAsync(uri, { mimeType: "image/png", UTI: "public.png", dialogTitle: t("recap.title", { year }) });
    } catch (error) {
      console.warn("[recap] share", error);
      Alert.alert(t("recap.shareError"));
    } finally {
      setSharing(false);
    }
  };

  const shareAll = async () => {
    if (!multiShare) return;
    setSharing(true);
    setCapturingAll(true);
    try {
      // Arka plandaki kartların çizilmesini bekle
      await new Promise((resolve) => setTimeout(resolve, 250));
      const urls: string[] = [];
      for (const slide of slides) {
        const node = captureRefs.current[slide.key];
        if (!node) continue;
        const uri = await captureRef(node, { format: "png", quality: 1, width: 1080, height: 1920, result: "tmpfile" });
        urls.push(uri.startsWith("file://") ? uri : `file://${uri}`);
      }
      setCapturingAll(false);
      await multiShare.open({ urls, type: "image/png", failOnCancel: false });
    } catch (error) {
      console.warn("[recap] share all", error);
      Alert.alert(t("recap.shareError"));
    } finally {
      setCapturingAll(false);
      setSharing(false);
    }
  };

  const onArea = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setArea({ w: width, h: height });
  };
  // Kart kalan alana 9:16 sığar
  const cardW = Math.floor(Math.min(area.w, area.h * (BASE_W / BASE_H)));

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 12 }]}>
      <StatusBar style="light" />

      {/* İlerleme çubukları */}
      <View style={styles.bars}>
        {slides.map((slide, i) => (
          <View key={slide.key} style={styles.bar}>
            <Animated.View
              style={[
                styles.barFill,
                {
                  width:
                    i < index || (i === index && (isFirst || isLast))
                      ? "100%"
                      : i === index
                        ? progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] })
                        : "0%",
                },
              ]}
            />
          </View>
        ))}
      </View>

      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={t("common.close")} hitSlop={8} onPress={() => router.back()} style={styles.headerButton}>
          <Ionicons name="close" size={24} color={CREAM} />
        </Pressable>
        <Text numberOfLines={1} style={styles.headerTitle}>
          {t("recap.title", { year })}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={muted ? t("recap.story.unmute") : t("recap.story.mute")}
          hitSlop={8}
          onPress={toggleMute}
          style={styles.headerButton}
        >
          <Ionicons name={muted ? "volume-mute-outline" : "volume-high-outline"} size={22} color={CREAM} />
        </Pressable>
      </View>

      {recap.books.length === 0 ? (
        <View style={styles.empty}>
          <BookTree size={88} />
          <Text style={styles.emptyTitle}>{t("recap.emptyTitle", { year })}</Text>
          <Text style={styles.emptyBody}>{t("recap.emptyBody")}</Text>
        </View>
      ) : (
        <>
          <View style={styles.cardArea} onLayout={onArea}>
            {cardW > 0 && (
              <View style={[styles.cardFrame, { borderRadius: 22 * (cardW / 390) }]}>
                {/* "Tümünü paylaş": her kart görünen kartın arkasında çizilir ve yakalanır */}
                {capturingAll && (
                  <View pointerEvents="none" style={styles.captureLayer}>
                    {slides.map((slide) => (
                      <View key={slide.key} style={StyleSheet.absoluteFill}>
                        <ScaledCard
                          width={cardW}
                          cardRef={(node) => {
                            captureRefs.current[slide.key] = node;
                          }}
                        >
                          {slide.node}
                        </ScaledCard>
                      </View>
                    ))}
                  </View>
                )}
                <ScaledCard width={cardW} cardRef={cardRef}>
                  {/* Giriş kartı ekranda hareketli; paylaşılan görselde durağan */}
                  {/* key: her kart kendi bileşeni olarak yeniden takılır, giriş hareketi her kartta çalışır */}
                  <CardEntrance key={current.key} value>
                    {current.key === "intro" ? <IntroCard {...props} animated /> : current.node}
                  </CardEntrance>
                </ScaledCard>
                {!isFirst && (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t("recap.story.prev")}
                      onPress={() => go(index - 1)}
                      onPressIn={() => setHeld(true)}
                      onPressOut={() => setHeld(false)}
                      onLongPress={() => undefined}
                      delayLongPress={250}
                      style={[styles.tapZone, { left: 0, width: "35%" }]}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t("recap.story.next")}
                      onPress={() => go(index + 1)}
                      onPressIn={() => setHeld(true)}
                      onPressOut={() => setHeld(false)}
                      onLongPress={() => undefined}
                      delayLongPress={250}
                      style={[styles.tapZone, { right: 0, width: "65%" }]}
                    />
                  </>
                )}
              </View>
            )}
          </View>

          {/* Alıntı kartında birden fazla alıntı varsa: ‹ 2 / 5 › (paylaşılan görselde yer almaz) */}
          {current.key === "quote" && quotes.length > 1 && (
            <View style={styles.picker}>
              <View style={styles.pickerRow}>
                <PickerButton icon="chevron-back" label={t("recap.prevQuote")} onPress={() => stepQuote(-1)} />
                <Text style={styles.pickerCount}>
                  {quoteIndex + 1} / {quotes.length}
                </Text>
                <PickerButton icon="chevron-forward" label={t("recap.nextQuote")} onPress={() => stepQuote(1)} />
              </View>
              {quote && quote.text.length > LONG_QUOTE ? <Text style={styles.pickerHint}>{t("recap.longQuote")}</Text> : null}
            </View>
          )}

          {isFirst ? (
            <Pressable accessibilityRole="button" onPress={start} style={({ pressed }) => [styles.primary, pressed && styles.pressed]}>
              <Text style={styles.primaryText}>{t("recap.story.intro.cta")}</Text>
            </Pressable>
          ) : isLast && multiShare ? (
            <View style={styles.buttonRow}>
              <Pressable
                accessibilityRole="button"
                disabled={sharing}
                onPress={() => void shareAll()}
                style={({ pressed }) => [styles.primary, styles.rowButton, (pressed || sharing) && styles.pressed]}
              >
                <Text style={styles.primaryText}>{sharing ? t("recap.sharing") : t("recap.story.shareAll")}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={sharing}
                onPress={() => void share()}
                style={({ pressed }) => [styles.secondary, styles.rowButton, (pressed || sharing) && styles.pressed]}
              >
                <Text style={styles.secondaryText}>{t("recap.story.shareMoment")}</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              disabled={sharing}
              onPress={() => void share()}
              style={({ pressed }) => [isLast ? styles.primary : styles.secondary, (pressed || sharing) && styles.pressed]}
            >
              <Ionicons name="share-outline" size={18} color={isLast ? WINE : CREAM} />
              <Text style={isLast ? styles.primaryText : styles.secondaryText}>{sharing ? t("recap.sharing") : t("recap.story.shareMoment")}</Text>
            </Pressable>
          )}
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
      style={({ pressed }) => [styles.pickerButton, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={18} color={CREAM} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: INK, paddingHorizontal: 16, gap: 10 },
  bars: { flexDirection: "row", gap: 4 },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: "rgba(254,249,244,0.25)", overflow: "hidden" },
  barFill: { height: "100%", backgroundColor: CREAM },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  headerTitle: { flex: 1, textAlign: "center", fontFamily: fonts.serif, fontSize: 18, color: CREAM },
  cardArea: { flex: 1, alignItems: "center", justifyContent: "center" },
  cardFrame: { overflow: "hidden" },
  captureLayer: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: -1 },
  buttonRow: { flexDirection: "row", gap: 10 },
  rowButton: { flex: 1 },
  tapZone: { position: "absolute", top: 0, bottom: 0 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 32, paddingBottom: 80 },
  emptyTitle: { fontFamily: fonts.serif, fontSize: 20, color: CREAM, textAlign: "center" },
  emptyBody: { fontFamily: fonts.sans, fontSize: 14, color: "rgba(254,249,244,0.7)", textAlign: "center" },
  picker: { alignItems: "center", gap: 2 },
  pickerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  pickerButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(254,249,244,0.25)",
    backgroundColor: "rgba(254,249,244,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  pickerCount: { fontFamily: fonts.sansSemiBold, fontSize: 14, minWidth: 48, textAlign: "center", fontVariant: ["tabular-nums"], color: CREAM },
  pickerHint: { fontFamily: fonts.sans, fontSize: 12, color: "rgba(254,249,244,0.7)" },
  primary: { height: 52, borderRadius: 26, backgroundColor: GOLD, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  primaryText: { fontFamily: fonts.sansSemiBold, fontSize: 16, color: WINE },
  secondary: {
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: "rgba(254,249,244,0.3)",
    backgroundColor: "rgba(254,249,244,0.1)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  secondaryText: { fontFamily: fonts.sansSemiBold, fontSize: 16, color: CREAM },
  pressed: { opacity: 0.7 },
});
