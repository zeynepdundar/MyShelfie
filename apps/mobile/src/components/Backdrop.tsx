import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { colors } from "@/theme";

/** Her ekranın zemini: düz krem (web › --sf-page-color). */
export function Backdrop({ children }: { children: ReactNode }) {
  return (
    <View style={styles.root}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
});
