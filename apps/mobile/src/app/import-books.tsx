import Ionicons from "@expo/vector-icons/Ionicons";
import { buildImport, CsvFormatError, IMPORT_LIMIT, type ImportPreview } from "@shelfie/types/importCsv";
import { File, type PickSingleFileResult } from "expo-file-system";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { Glass } from "@/components/Glass";
import { ModalHeader } from "@/components/ModalHeader";
import { Txt } from "@/components/Txt";
import { useI18n, type MessageKey } from "@/i18n";
import { booksApi } from "@/lib/books";
import { useBooks } from "@/providers/BooksProvider";
import { colors, fonts, radius } from "@/theme";

/** Telefonda büyük dosya okumayı sınırla (Goodreads dışa aktarımları birkaç MB olur). */
const MAX_FILE_MB = 10;

type Step =
  | { kind: "pick"; error?: string }
  | { kind: "reading" }
  | { kind: "preview"; preview: ImportPreview; fileName: string }
  | { kind: "importing" }
  | { kind: "done"; count: number };

/**
 * CSV içe aktarma (web › ImportCsvModal ile aynı akış ve aynı ayrıştırıcı):
 * dosya seç → önizleme → içe aktar. Dosya telefonda okunur; sunucuya yalnızca
 * kitap listesi gider, kapak ve sayfa sayısı orada katalogdan tamamlanır.
 */
export default function ImportBooks() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { books, reload } = useBooks();
  const [step, setStep] = useState<Step>({ kind: "pick" });

  /** Tekil/çoğul: count 1 ise "<key>One". */
  const tp = (key: string, count: number, params: Record<string, string | number> = {}) =>
    t((count === 1 ? `${key}One` : key) as MessageKey, { count, ...params });

  const pick = async () => {
    let picked: PickSingleFileResult;
    try {
      picked = await File.pickFileAsync({
        mimeTypes: ["text/csv", "text/comma-separated-values", "application/csv", "text/plain"],
      });
    } catch (error) {
      console.warn("[import] picker", error);
      setStep({ kind: "pick", error: t("importBooks.errors.unreadable") });
      return;
    }
    if (picked.canceled) return;
    const file = picked.result;

    if (file.size && file.size > MAX_FILE_MB * 1024 * 1024) {
      setStep({ kind: "pick", error: t("importBooks.errors.unreadable") });
      return;
    }

    setStep({ kind: "reading" });
    try {
      const text = await file.text();
      const preview = buildImport(text, books);
      setStep({ kind: "preview", preview, fileName: file.name });
    } catch (error) {
      const message =
        error instanceof CsvFormatError
          ? t(`importBooks.errors.${error.reason}` as MessageKey, { limit: IMPORT_LIMIT })
          : t("importBooks.errors.unreadable");
      if (!(error instanceof CsvFormatError)) console.warn("[import] read", error);
      setStep({ kind: "pick", error: message });
    }
  };

  const confirm = async (preview: ImportPreview) => {
    setStep({ kind: "importing" });
    try {
      const { imported } = await booksApi.importBooks(preview.books);
      await reload();
      setStep({ kind: "done", count: imported });
    } catch (error) {
      console.warn("[import] upload", error);
      setStep({ kind: "pick", error: t("importBooks.errors.failed") });
    }
  };

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
      <ModalHeader title={t("importBooks.title")} subtitle={t("importBooks.subtitle")} />

      {step.kind === "pick" && (
        <>
          <Pressable
            accessibilityRole="button"
            onPress={() => void pick()}
            style={({ pressed }) => [styles.drop, pressed && { opacity: 0.75 }]}
          >
            <Ionicons name="document-text-outline" size={30} color={colors.burgundy} />
            <Txt style={styles.dropText}>{t("importBooks.pick")}</Txt>
          </Pressable>
          <Txt variant="caption">{t("importBooks.formats")}</Txt>
          {step.error ? <Txt style={styles.error}>{step.error}</Txt> : null}
        </>
      )}

      {(step.kind === "reading" || step.kind === "importing") && (
        <View style={styles.busy}>
          <ActivityIndicator color={colors.accentInk} />
          <Txt variant="body">{t(step.kind === "reading" ? "importBooks.reading" : "importBooks.importing")}</Txt>
        </View>
      )}

      {step.kind === "preview" && (
        <>
          <Txt variant="caption" numberOfLines={1}>
            {step.fileName}
          </Txt>
          <Glass style={styles.summary}>
            <Txt variant="label">
              {step.preview.books.length === 0
                ? t("importBooks.nothing")
                : tp("importBooks.ready", step.preview.books.length)}
            </Txt>
            {step.preview.duplicates > 0 && <Txt variant="caption">{tp("importBooks.duplicates", step.preview.duplicates)}</Txt>}
            {step.preview.unfinished > 0 && <Txt variant="caption">{tp("importBooks.unfinished", step.preview.unfinished)}</Txt>}
            {step.preview.noStatus > 0 && <Txt variant="caption">{tp("importBooks.noStatus", step.preview.noStatus)}</Txt>}
            {step.preview.problems.length > 0 && (
              <Txt variant="caption">{tp("importBooks.skipped", step.preview.problems.length)}</Txt>
            )}
          </Glass>

          {step.preview.books.length > 0 && (
            <View style={styles.sample}>
              <Txt variant="eyebrow">{t("importBooks.sample").toLocaleUpperCase()}</Txt>
              {step.preview.books.slice(0, 5).map((book, i) => (
                <View key={i} style={styles.sampleRow}>
                  <Txt numberOfLines={1} style={styles.sampleTitle}>
                    {book.title}
                  </Txt>
                  <Txt variant="caption" numberOfLines={1}>
                    {book.author}
                  </Txt>
                </View>
              ))}
              {step.preview.books.length > 5 && (
                <Txt variant="caption">{t("importBooks.more", { count: step.preview.books.length - 5 })}</Txt>
              )}
            </View>
          )}

          <View style={styles.actions}>
            {step.preview.books.length > 0 && (
              <Button
                title={tp("importBooks.confirm", step.preview.books.length)}
                icon="download-outline"
                onPress={() => void confirm(step.preview)}
              />
            )}
            <Button title={t("importBooks.another")} variant="secondary" onPress={() => void pick()} />
          </View>
        </>
      )}

      {step.kind === "done" && (
        <View style={styles.busy}>
          <Ionicons name="checkmark-circle" size={40} color={colors.success} />
          <Txt variant="heading" style={styles.center}>
            {tp("importBooks.done", step.count)}
          </Txt>
          <Button title={t("importBooks.finish")} onPress={() => router.back()} style={styles.finish} />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 14 },
  center: { textAlign: "center" },
  drop: {
    marginTop: 8,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 32,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.edge,
    backgroundColor: colors.glass,
  },
  dropText: { fontFamily: fonts.sansSemiBold, fontSize: 15, color: colors.burgundy },
  error: { fontFamily: fonts.sansMedium, fontSize: 14, color: colors.danger },
  busy: { alignItems: "center", gap: 12, paddingVertical: 40 },
  summary: { gap: 6 },
  sample: { gap: 8 },
  sampleRow: { gap: 1 },
  sampleTitle: { fontFamily: fonts.serifRegular, fontSize: 16, color: colors.text },
  actions: { gap: 10, marginTop: 6 },
  finish: { alignSelf: "stretch", marginTop: 8 },
});
