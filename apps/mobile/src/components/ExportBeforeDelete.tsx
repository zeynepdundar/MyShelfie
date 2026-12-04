import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { Button } from "@/components/Button";
import { Glass } from "@/components/Glass";
import { Txt } from "@/components/Txt";
import { useI18n } from "@/i18n";
import { shareExport } from "@/lib/exportData";
import { useBooks } from "@/providers/BooksProvider";

/**
 * Hesap silme ekranında: silmeden önce kitapları ve alıntıları CSV olarak
 * indirme (web › hesap silme penceresindeki "önce verilerini indir" ile aynı
 * amaç). Kitaplık boşsa görünmez.
 */
export function ExportBeforeDelete() {
  const { t } = useI18n();
  const { books } = useBooks();
  const [busy, setBusy] = useState<"books" | "quotes" | null>(null);
  const quoteCount = books.reduce((sum, b) => sum + (b.quotes?.length ?? 0), 0);

  if (books.length === 0) return null;

  const run = async (kind: "books" | "quotes") => {
    setBusy(kind);
    try {
      await shareExport(kind, books, t("exportData.title"));
    } catch (error) {
      console.warn("[export]", error);
      Alert.alert(t("exportData.error"));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Glass style={styles.card}>
      <Txt variant="label">{t("account.exportFirst")}</Txt>
      <Txt variant="caption">{t("account.exportFirstHint")}</Txt>
      <View style={styles.actions}>
        <Button
          compact
          variant="secondary"
          icon="share-outline"
          title={t("exportData.books", { count: books.length })}
          loading={busy === "books"}
          disabled={busy !== null}
          onPress={() => void run("books")}
          style={styles.action}
        />
        {quoteCount > 0 && (
          <Button
            compact
            variant="secondary"
            icon="share-outline"
            title={t("exportData.quotes", { count: quoteCount })}
            loading={busy === "quotes"}
            disabled={busy !== null}
            onPress={() => void run("quotes")}
            style={styles.action}
          />
        )}
      </View>
    </Glass>
  );
}

const styles = StyleSheet.create({
  card: { gap: 6 },
  actions: { flexDirection: "row", gap: 8, marginTop: 6 },
  action: { flex: 1 },
});
