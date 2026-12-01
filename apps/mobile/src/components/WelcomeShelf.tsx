import { StyleSheet, View } from "react-native";

import { Txt } from "@/components/Txt";
import { colors, fonts } from "@/theme";

/* Karşılama ekranının ortasındaki küçük sahne: rafta duran kitap sırtları ve
   önüne yaslanmış bir alıntı yaprağı. Uygulamanın iki karakterini (raf ve el
   yazılı alıntı defteri) fotoğraf kullanmadan, temanın renkleriyle gösterir. */

type Spine = { color: string; height: number; width: number; tilt?: number };

const SPINES: Spine[] = [
  { color: "#7a2e3a", height: 128, width: 30 },
  { color: "#2f5d62", height: 112, width: 24 },
  { color: "#E7B85B", height: 140, width: 34 },
  { color: "#2c3e66", height: 120, width: 26 },
  { color: "#C8794F", height: 104, width: 22 },
  { color: "#3f5f3a", height: 132, width: 30, tilt: -9 },
  { color: "#5a2134", height: 116, width: 26 },
];

export function WelcomeShelf({ quote, source }: { quote: string; source: string }) {
  return (
    <View style={styles.scene} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.row}>
        {SPINES.map((spine, index) => (
          <View
            key={index}
            style={[
              styles.spine,
              {
                backgroundColor: spine.color,
                height: spine.height,
                width: spine.width,
                transform: spine.tilt ? [{ rotate: `${spine.tilt}deg` }, { translateX: 6 }] : undefined,
              },
            ]}
          >
            <View style={styles.band} />
            <View style={[styles.band, styles.bandBottom]} />
          </View>
        ))}
      </View>
      <View style={styles.shelf} />

      <View style={styles.paper}>
        <View style={styles.tape} />
        <View style={styles.margin} />
        <Txt variant="quote" style={styles.quote}>
          {quote}
        </Txt>
        <Txt style={styles.source}>{source}</Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { alignItems: "center", justifyContent: "center", paddingTop: 8, paddingBottom: 24 },
  row: { flexDirection: "row", alignItems: "flex-end", gap: 4 },
  spine: {
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    justifyContent: "space-between",
    paddingVertical: 14,
  },
  band: { height: 3, marginHorizontal: 5, backgroundColor: "rgba(254, 249, 244, 0.45)", borderRadius: 1 },
  bandBottom: { marginBottom: 6 },
  shelf: { width: 260, height: 7, borderRadius: 4, backgroundColor: "#E7B85B", marginTop: 2 },
  paper: {
    marginTop: -46,
    marginLeft: 70,
    width: 230,
    paddingVertical: 14,
    paddingRight: 14,
    paddingLeft: 26,
    backgroundColor: colors.paper,
    borderRadius: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(43, 30, 26, 0.12)",
    transform: [{ rotate: "-2.5deg" }],
    shadowColor: "#2b1e1a",
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 3, height: 6 },
    elevation: 4,
  },
  tape: {
    position: "absolute",
    top: -9,
    alignSelf: "center",
    left: 80,
    width: 64,
    height: 18,
    backgroundColor: "rgba(201, 170, 128, 0.6)",
    transform: [{ rotate: "-3deg" }],
  },
  margin: { position: "absolute", left: 16, top: 0, bottom: 0, width: 1, backgroundColor: colors.paperMargin },
  quote: { fontSize: 17, lineHeight: 24 },
  source: { marginTop: 6, fontFamily: fonts.sansMedium, fontSize: 11, color: colors.textMuted },
});
