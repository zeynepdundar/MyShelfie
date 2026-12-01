import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { Txt } from "@/components/Txt";

/** Hazinem ve kitap detayındaki bölüm başlıkları — hepsi aynı stilde. */
export function SectionTitle({ title, meta, action }: { title: string; meta?: string; action?: ReactNode }) {
  return (
    <View style={styles.row}>
      <Txt variant="heading">{title}</Txt>
      {meta ? <Txt variant="caption">{meta}</Txt> : null}
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
});
