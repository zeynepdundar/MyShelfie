import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, radius } from "@/theme";

/**
 * Kart: krem zeminde beyaz yüzey, ince kenar ve hafif bordo tonlu gölge
 * (web › --sf-surface-2 + --sf-shadow-card). `strong` geriye dönük uyum için
 * duruyor; açık temada iki yüzey aynı.
 */
export function Glass({
  children,
  style,
  padded = true,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  strong?: boolean;
  padded?: boolean;
}) {
  return <View style={[styles.card, padded && styles.padded, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.edge,
    backgroundColor: colors.glass,
    shadowColor: "#5a2134",
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  padded: { padding: 16 },
});
