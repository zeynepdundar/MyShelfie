import type { Book } from "@shelfie/types";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { G, Path } from "react-native-svg";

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

/**
 * Oynatıcıdaki kartın içeriği gelirken yarım saniyede hafifçe yukarı kayarak
 * belirir (zemin sabit). Paylaşım için çizilen kopyalarda kapalı; Reanimated
 * "hareketi azalt" açıkken kendiliğinden atlar.
 */
const EnterContext = createContext(false);
export const CardEntrance = EnterContext.Provider;

/** İçerik her takıldığında (yeni kart) 0'dan 1'e: opaklık ve 12 px yukarı kayma. */
function EnterView({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  const p = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (!reduce) p.value = withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic) });
  }, [p, reduce]);
  const style = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: 12 * (1 - p.value) }] }));
  return <Animated.View style={[{ flex: 1 }, style]}>{children}</Animated.View>;
}

/** Kartın kendi küçük hareketi açık mı: yalnız oynatıcıda, "hareketi azalt" kapalıyken. */
function useMotion() {
  const enter = useContext(EnterContext);
  const reduce = useReducedMotion();
  return enter && !reduce;
}

type MotionKind = "rise" | "fade" | "pop";

/** Bir kez beliren öğe: aşağıdan yükselir, solarak gelir ya da küçükten büyür. */
function Appear({ kind = "rise", delay = 0, duration = 520, style, children }: { kind?: MotionKind; delay?: number; duration?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const on = useMotion();
  const p = useSharedValue(on ? 0 : 1);
  useEffect(() => {
    if (on) p.value = withDelay(delay, withTiming(1, { duration, easing: Easing.out(Easing.cubic) }));
  }, [on, p, delay, duration]);
  const animated = useAnimatedStyle(() => {
    if (kind === "fade") return { opacity: p.value };
    if (kind === "pop") return { opacity: p.value, transform: [{ scale: 0.6 + 0.4 * p.value }] };
    return { opacity: p.value, transform: [{ translateY: 28 * (1 - p.value) }] };
  });
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

/** Alttan büyüyen grafik çubuğu. */
function GrowBar({ delay, style }: { delay: number; style: StyleProp<ViewStyle> }) {
  const on = useMotion();
  const p = useSharedValue(on ? 0 : 1);
  useEffect(() => {
    if (on) p.value = withDelay(delay, withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) }));
  }, [on, p, delay]);
  const animated = useAnimatedStyle(() => ({ transform: [{ scaleY: p.value }] }));
  return <Animated.View style={[style, { transformOrigin: "bottom" }, animated]} />;
}

/** Alıntının harf harf yazılma süresi: harf başına ~18 ms; en az 0,6, en fazla 1,6 sn. */
const typeDuration = (length: number) => Math.min(1600, Math.max(600, length * 18));

/**
 * Metni el yazısıyla yazılıyormuş gibi harf harf açar (yalnız oynatıcıda;
 * "hareketi azalt" açıkken ve paylaşılan görselde tamamı görünür).
 * Kalan kısım saydam çizilir: satırlar yazarken kaymaz.
 */
function TypeOut({ text, delay = 300 }: { text: string; delay?: number }) {
  const on = useMotion();
  const [count, setCount] = useState(on ? 0 : text.length);
  useEffect(() => {
    if (!on) {
      setCount(text.length);
      return;
    }
    setCount(0);
    let frame = 0;
    const start = Date.now() + delay;
    const duration = typeDuration(text.length);
    const tick = () => {
      const k = Math.min(1, Math.max(0, (Date.now() - start) / duration));
      setCount(Math.round(text.length * k));
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [on, text, delay]);
  return (
    <>
      {text.slice(0, count)}
      <Text style={{ color: "transparent" }}>{text.slice(count)}</Text>
    </>
  );
}

/** Sayı 0'dan hedefe yükselir. */
function CountUp({ value, locale, style }: { value: number; locale: string; style: StyleProp<TextStyle> }) {
  const on = useMotion();
  const [shown, setShown] = useState(on ? 0 : value);
  useEffect(() => {
    if (!on) {
      setShown(value);
      return;
    }
    let frame = 0;
    const start = Date.now();
    const tick = () => {
      const k = Math.min(1, Math.max(0, (Date.now() - start - 250) / 900));
      setShown(Math.round(value * (1 - Math.pow(1 - k, 3))));
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [on, value]);
  return (
    <Text adjustsFontSizeToFit numberOfLines={1} style={style}>
      {shown.toLocaleString(locale)}
    </Text>
  );
}

function Card({ background, backdrop, children }: { background: string; backdrop?: ReactNode; children: ReactNode }) {
  const enter = useContext(EnterContext);
  return (
    <View style={{ width: BASE_W, height: BASE_H, backgroundColor: background, paddingTop: 64, paddingHorizontal: 52, paddingBottom: 44, overflow: "hidden" }}>
      {backdrop}
      {enter ? (
        <EnterView>{children}</EnterView>
      ) : (
        <View style={{ flex: 1 }}>{children}</View>
      )}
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
        {/* Sırtlar soldan sağa, birer birer rafa dizilir */}
        {shown.map((book, i) => (
          <Appear key={book.id} delay={200 + i * 70}>
            <Spine book={book} />
          </Appear>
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

/**
 * Giriş kartının alt köşesindeki açık kitap: yalnız hatlar, çok soluk, hafif eğik
 * ve sağdan taşıyor (web › recap-page ile aynı çizim). Ekranda havadaki sayfa
 * yavaşça kalkıp iner ve kitap hafifçe süzülür; paylaşılan görselde ve
 * "hareketi azalt" açıkken durağandır.
 */
const BOOK_PAGE_A = [302, 364, 352, 302, 412, 264, 474, 258, 456, 332, 444, 420, 450, 512, 404, 522, 344, 544, 302, 600];
const BOOK_PAGE_B = [302, 364, 320, 296, 346, 250, 380, 226, 372, 310, 366, 410, 372, 508, 350, 526, 324, 556, 302, 600];

/** "M x y C … C …" yolunu iki uç arasında t kadar ilerletir (iki yolun komutları aynı). */
function pagePath(t: number) {
  "worklet";
  const n = BOOK_PAGE_A.map((a, i) => a + (BOOK_PAGE_B[i] - a) * t);
  return `M${n[0]} ${n[1]} C ${n[2]} ${n[3]} ${n[4]} ${n[5]} ${n[6]} ${n[7]} C ${n[8]} ${n[9]} ${n[10]} ${n[11]} ${n[12]} ${n[13]}`;
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

function OpenBookLines({ animated }: { animated: boolean }) {
  const reduce = useReducedMotion();
  const moving = animated && !reduce;
  const t = useSharedValue(0);
  useEffect(() => {
    if (!moving) return;
    t.value = withRepeat(withTiming(1, { duration: 3500, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(t);
  }, [moving, t]);
  const pageProps = useAnimatedProps(() => ({ d: pagePath(t.value) }));
  const floatStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -8 * t.value }] }));

  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", top: 0, left: 0, width: BASE_W, height: BASE_H }, floatStyle]}>
      <Svg width={BASE_W} height={BASE_H} viewBox={`0 0 ${BASE_W} ${BASE_H}`} fill="none" stroke="rgba(254,249,244,0.14)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <G transform="translate(346 706) rotate(-9) scale(0.96) translate(-300 -470)">
          <Path d="M300 360 C 250 322 170 300 88 318 C 82 400 77 482 70 566 C 150 551 232 560 300 604" />
          <Path d="M300 360 C 352 318 432 304 508 326 C 513 410 518 490 524 572 C 446 556 370 562 300 604" />
          <Path d="M300 360 C 297 440 303 520 300 604" />
          <Path d="M300 618 C 240 572 150 565 66 582" />
          <Path d="M300 618 C 360 574 450 570 528 588" />
          <Path d="M70 566 L 66 582" />
          <Path d="M524 572 L 528 588" />
          <Path d="M112 360 C 160 346 220 350 270 380" />
          <Path d="M108 398 C 168 384 214 392 268 418" />
          <Path d="M106 438 C 150 426 196 430 246 452" />
          <Path d="M104 476 C 170 464 222 474 266 498" />
          <Path d="M102 516 C 140 508 176 510 206 520" />
          <Path d="M330 470 C 362 452 398 444 430 446" />
          <Path d="M326 506 C 360 490 392 484 426 488" />
          <AnimatedPath animatedProps={pageProps} />
        </G>
      </Svg>
    </Animated.View>
  );
}

export function IntroCard(props: CardProps & { animated?: boolean }) {
  const { recap, t, locale, animated = false } = props;
  return (
    <Card background={C.burgundy} backdrop={<OpenBookLines animated={animated} />}>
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
              <Appear kind="fade" delay={700 + i * 30} duration={400}>
                <Text
                  style={{
                    fontFamily: i === busiest ? fonts.serif : fonts.serifRegular,
                    fontSize: i === busiest ? 26 : 17,
                    color: i === busiest ? C.gold : "rgba(254,249,244,0.75)",
                  }}
                >
                  {n}
                </Text>
              </Appear>
            )}
            {/* Çubuklar alttan büyür */}
            <GrowBar
              delay={200 + i * 40}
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
          <Appear delay={150} duration={600} style={{ marginTop: 44, alignSelf: "center" }}>
          <View
            style={{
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
          </Appear>
          {rating > 0 && (
            <View style={{ marginTop: 30, flexDirection: "row", justifyContent: "center", gap: 6 }}>
              {/* Yıldızlar tek tek dolar */}
              {Array.from({ length: 5 }, (_, i) => (
                <Appear key={i} kind="pop" delay={650 + i * 110} duration={360}>
                  <Text style={{ fontSize: 36, color: i < rating ? C.gold : "rgba(254,249,244,0.25)" }}>★</Text>
                </Appear>
              ))}
            </View>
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
      <Appear delay={150} duration={600} style={{ marginTop: 36, flex: 1 }}>
      <View
        style={{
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
          <TypeOut text={`“${quote.text}”`} />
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
      </Appear>
      <Appear kind="fade" delay={700} duration={400}>
        <Text style={{ marginTop: 22, fontFamily: fonts.sans, fontSize: 20, color: C.mutedInk }}>{tp(t, "recap.story.quote.count", recap.quoteCount)}</Text>
      </Appear>
      <Footer {...props} />
    </Card>
  );
}

export function FinalCard(props: CardProps & { nextGoal: number | null }) {
  const { recap, t, locale, nextGoal } = props;
  const avg = recap.books.length ? Math.round(recap.pages / recap.books.length) : 0;
  const stats = [
    { value: recap.books.length, label: t("recap.story.final.books") },
    { value: recap.pages, label: t("recap.story.final.pages") },
    { value: recap.quoteCount, label: t("recap.story.final.quotes") },
    { value: avg, label: t("recap.story.final.avg") },
  ];
  return (
    <Card background={C.wine}>
      {/* Önce bu yılın rakamları, altta gelecek yılın hedefi: ikisi ayrı başlıklı */}
      <Eyebrow color={C.gold} locale={locale}>
        {t("recap.story.final.eyebrow")}
      </Eyebrow>
      <Text style={{ marginTop: 24, fontFamily: fonts.serif, fontSize: 76, lineHeight: 78, color: C.cream }}>{t("recap.story.final.title", { year: recap.year })}</Text>
      <View style={{ marginTop: 40, flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
        {stats.map((s) => (
          <View key={s.label} style={{ width: (BASE_W - 104 - 14) / 2, borderRadius: 20, backgroundColor: "rgba(254,249,244,0.08)", paddingVertical: 20, paddingHorizontal: 22 }}>
            {/* Rakamlar 0'dan sayarak yükselir */}
            <CountUp value={s.value} locale={locale} style={{ fontFamily: fonts.serif, fontSize: 44, lineHeight: 48, color: C.cream }} />
            <Text style={{ marginTop: 8, fontFamily: fonts.sans, fontSize: 17, color: "rgba(254,249,244,0.75)" }}>{s.label}</Text>
          </View>
        ))}
      </View>
      {/* Gelecek yılın kutusu en son belirir */}
      <Appear delay={1100} duration={600} style={{ marginTop: "auto" }}>
      <View style={{ borderRadius: 20, borderWidth: 1, borderColor: "rgba(230,187,97,0.45)", paddingVertical: 22, paddingHorizontal: 24 }}>
        <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 15, letterSpacing: 2.4, color: C.gold }}>
          {t("recap.story.final.nextLabel", { year: recap.year + 1 }).toLocaleUpperCase(locale)}
        </Text>
        <Text style={{ marginTop: 10, fontFamily: fonts.serifRegular, fontSize: 30, lineHeight: 36, color: C.cream }}>
          {nextGoal ? tp(t, "recap.story.final.goal", nextGoal) : t("recap.story.final.noGoal")}
        </Text>
      </View>
      </Appear>
      <Footer {...props} dark right="myshelfie.space" />
    </Card>
  );
}
