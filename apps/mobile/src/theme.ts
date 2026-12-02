/* ============================================================================
   MyShelfie mobil teması — web'deki globals.css (--sf-*) ile aynı palet.
   Açık görünüm: krem zemin (#FEF9F4), beyaz kartlar, koyu kahve metin.
   Bordo (#5A2134) sekme çubuğu ve krem zemindeki vurgu metni; bal altını
   (#E7B85B) yalnızca dolu yüzeylerde (butonlar, seçili çip, seçili sekme).
   Altın krem zeminde yazı/ikon olarak okunmaz: orada accentInk (bordo) kullan.
   Eski anahtar adları (green*, mint) korunur, değerleri yeni palete eşlenir.
   ========================================================================== */

export const colors = {
  cream: "#fef9f4",
  burgundy: "#5a2134",
  espresso: "#2b1e1a",

  /* "green*" artık bordo tonları (avatar, kapak yer tutucusu, künye) */
  green900: "#2a1118",
  green800: "#3f1624",
  green600: "#5a2134",
  green500: "#7a3349",
  green400: "#8e5466",

  yellow500: "#d4a243",
  yellow400: "#e7b85b",
  yellow200: "#f1d08e",

  /** Krem zeminde vurgu metni ve ikonları (kalp, yükleniyor, başlık üstü etiket). */
  accentInk: "#5a2134",

  mint: "#5a2134", // istatistik rakamları
  mintStrong: "#7a3349",

  success: "#2f7a55",
  danger: "#b3261e",
  dangerStrong: "#a81f1f",

  text: "#2b1e1a",
  textMuted: "rgba(43, 30, 26, 0.62)",
  textFaint: "rgba(43, 30, 26, 0.4)",
  textOnAccent: "#2b1e1a",

  /** Bordo yüzeylerdeki (sekme çubuğu) metin. */
  textOnDark: "#fef9f4",
  textOnDarkMuted: "rgba(254, 249, 244, 0.62)",

  /** Filtre çipleri / dil seçici: kum rengi seçili hap (web › --sf-seg-selected). */
  sand: "#ede2d3",

  /** Kartlar: sıcak fildişi, ince sıcak bej kenar ve yumuşak gölge (bkz. Glass). */
  glass: "#fffcf7",
  glassStrong: "#fffcf7",
  glassModal: "#fffdf9",

  control: "rgba(43, 30, 26, 0.05)",
  controlPressed: "rgba(43, 30, 26, 0.1)",
  controlBorder: "rgba(43, 30, 26, 0.16)",

  edge: "#e9dfd2",
  line: "rgba(43, 30, 26, 0.1)",
  lineStrong: "rgba(43, 30, 26, 0.2)",

  /** Alıntı yaprağı: fildişi, çok silik çizgiler, tek ince bordo kenar çizgisi. */
  paper: "#fffdf7",
  paperLine: "rgba(90, 33, 52, 0.07)",
  paperMargin: "rgba(90, 33, 52, 0.5)",
  paperInk: "#5a2134",

  background: "#fef9f4",
} as const;

export const fonts = {
  serif: "Fraunces_600SemiBold",
  serifRegular: "Fraunces_400Regular",
  serifItalic: "Fraunces_400Regular_Italic",
  sans: "Inter_400Regular",
  sansMedium: "Inter_500Medium",
  sansSemiBold: "Inter_600SemiBold",
  /** Alıntılar için el yazısı (web › Kalam, Türkçe karakter destekli). */
  hand: "Kalam_400Regular",
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
  pill: 999,
} as const;

/** Durumun rozet renkleri (web › BOOK_STATUS_TONE ile aynı eşleme). */
export const statusTone = {
  completed: { fg: colors.success, bg: "rgba(47, 122, 85, 0.1)" },
  inProgress: { fg: "#7a5a12", bg: "rgba(231, 184, 91, 0.25)" },
  wantToRead: { fg: colors.burgundy, bg: "rgba(90, 33, 52, 0.08)" },
} as const;

/** Saydam sekme çubuğunun altında içerik kalmasın diye liste sonuna eklenen boşluk. */
export const TAB_BAR_SPACE = 84;
