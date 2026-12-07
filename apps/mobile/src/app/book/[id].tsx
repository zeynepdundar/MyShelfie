import Ionicons from "@expo/vector-icons/Ionicons";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BookCover } from "@/components/BookCover";
import { Button } from "@/components/Button";
import { Glass } from "@/components/Glass";
import { QuoteCard } from "@/components/QuoteCard";
import { openQuoteActions } from "@/lib/quoteActions";
import { SectionTitle } from "@/components/SectionTitle";
import { DateField } from "@/components/DateField";
import { Field } from "@/components/Field";
import { EmptyState } from "@/components/States";
import { Txt } from "@/components/Txt";
import { useI18n } from "@/i18n";
import type { BookPatch } from "@/lib/books";
import { getBookStatus } from "@/lib/bookStatus";
import { openFinishSheet, openStatusMenu, startReadingPatch } from "@/lib/statusActions";
import { StatusBadge } from "@/components/StatusBadge";
import { useBooks } from "@/providers/BooksProvider";
import { colors } from "@/theme";

export default function BookDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { getBook, updateBook, removeBook, removeQuote } = useBooks();
  const [saving, setSaving] = useState(false);

  const book = getBook(id);

  if (!book) {
    return (
      <View style={[styles.content, { paddingTop: insets.top + 64 }]}>
        <EmptyState icon="help-circle-outline" title={t("book.notFound")} />
      </View>
    );
  }

  const status = getBookStatus(book);
  const quotes = book.quotes ?? [];

  const patch = async (changes: BookPatch) => {
    setSaving(true);
    try {
      await updateBook(book.id, changes);
    } catch {
      Alert.alert(t("common.error"));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () =>
    Alert.alert(t("book.deleteConfirmTitle"), t("book.deleteConfirmBody", { title: book.title }), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("common.delete"),
        style: "destructive",
        onPress: async () => {
          try {
            await removeBook(book.id);
            router.back();
          } catch {
            Alert.alert(t("common.error"));
          }
        },
      },
    ]);

  const confirmRemoveQuote = (quoteId: string) =>
    Alert.alert(t("book.deleteQuoteConfirm"), undefined, [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("common.delete"), style: "destructive", onPress: () => void removeQuote(book.id, quoteId) },
    ]);

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={styles.headerActions}>
              <Pressable
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={book.isFavorite ? t("book.removeFavorite") : t("book.addFavorite")}
                onPress={() => patch({ isFavorite: !book.isFavorite })}
              >
                <Ionicons
                  name={book.isFavorite ? "heart" : "heart-outline"}
                  size={24}
                  color={book.isFavorite ? colors.accentInk : colors.text}
                />
              </Pressable>
              <Pressable hitSlop={10} accessibilityRole="button" accessibilityLabel={t("book.deleteBook")} onPress={confirmDelete}>
                <Ionicons name="trash-outline" size={22} color={colors.text} />
              </Pressable>
            </View>
          ),
        }}
      />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 56, paddingBottom: insets.bottom + 32 }]}
        // Not yazarken klavye alanın üstüne binmesin; dokunuşlar düğmelere geçsin
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <BookCover uri={book.coverUrl} title={book.title} width={120} />
          <View style={styles.heroText}>
            <Txt variant="title">{book.title}</Txt>
            <Txt variant="body" style={styles.author}>
              {t("book.by", { author: book.author })}
            </Txt>
          </View>
        </View>

        <Glass style={styles.card}>
          {/* Durum: ileri adım tek düğmeyle; geri dönüşler rozetteki menüde */}
          <View style={styles.statusHead}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("statusMenu.title")}
              accessibilityHint={t("statusMenu.hint")}
              onPress={() => openStatusMenu(book, t, (changes) => void patch(changes))}
              style={styles.statusPress}
              hitSlop={8}
            >
              <StatusBadge status={status} />
              <Ionicons name="chevron-down" size={14} color={colors.textMuted} />
            </Pressable>
          </View>
          {status === "wantToRead" && (
            <Button title={t("statusMenu.start")} icon="play" onPress={() => void patch(startReadingPatch())} loading={saving} />
          )}
          {status === "inProgress" && (
            <Button title={t("statusMenu.finish")} icon="checkmark-done" onPress={() => openFinishSheet(book.id)} />
          )}

          {/* Tarihler düzeltilebilir: istatistik, hedef ve yıllık özet bitiş tarihine bakar */}
          <View style={styles.dates}>
            {status !== "wantToRead" && (
              <DateField
                label={t("dates.startedOn")}
                value={book.startDate}
                disabled={saving}
                onChange={(startDate) => {
                  // Başlangıç bitişten sonraya çekilirse bitiş de o güne gelir (okunmuş kitapta)
                  const end = (book.endDate ?? book.dateRead)?.slice(0, 10);
                  void patch(
                    status === "completed" && end && startDate > end
                      ? { startDate, endDate: startDate, dateRead: startDate }
                      : { startDate }
                  );
                }}
              />
            )}
            {status === "completed" && (
              <DateField
                label={t("dates.finishedOn")}
                value={book.endDate ?? book.dateRead}
                disabled={saving}
                onChange={(endDate) => {
                  // Bitiş başlangıçtan önceye çekilirse başlangıç da o güne gelir
                  const start = book.startDate?.slice(0, 10);
                  void patch(start && endDate < start ? { endDate, dateRead: endDate, startDate: endDate } : { endDate, dateRead: endDate });
                }}
              />
            )}
            <View style={styles.infoRow}>
              <Txt variant="label">{t("book.pages")}</Txt>
              <Txt style={styles.muted}>{book.pages ? String(book.pages) : "—"}</Txt>
            </View>
          </View>

          {/* Puan yalnızca okunmuş kitaplarda (web ile aynı); kalp favoridir, ayrı */}
          {status === "completed" && (
            <View style={styles.ratingRow}>
              <Txt variant="label" style={styles.muted}>
                {t("book.rating")}
              </Txt>
              <View style={styles.stars}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Pressable
                    key={n}
                    hitSlop={6}
                    disabled={saving}
                    accessibilityRole="button"
                    accessibilityLabel={`${n}/5`}
                    onPress={() => patch({ rating: book.rating === n ? null : n })}
                  >
                    <Ionicons
                      name={(book.rating ?? 0) >= n ? "star" : "star-outline"}
                      size={24}
                      color={(book.rating ?? 0) >= n ? colors.yellow400 : colors.textFaint}
                    />
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </Glass>

        <BookNotes notes={book.notes} saving={saving} onSave={(notes) => patch({ notes })} />

        <View style={styles.section}>
          <SectionTitle title={t("book.quotes")} meta={quotes.length ? String(quotes.length) : undefined} />
          {quotes.length === 0 ? <Txt variant="caption">{t("book.noQuotes")}</Txt> : null}
          {quotes.map((quote) => (
            <QuoteCard
              key={quote.id}
              text={quote.text}
              notes={quote.notes}
              meta={quote.page ? t("treasures.page", { page: quote.page }) : undefined}
              onPress={() =>
                openQuoteActions({
                  bookId: book.id,
                  quoteId: quote.id,
                  labels: { edit: t("quoteActions.edit"), delete: t("common.delete"), cancel: t("common.cancel") },
                  onDelete: () => confirmRemoveQuote(quote.id),
                })
              }
            />
          ))}
          <Button
            title={t("book.addQuote")}
            variant="secondary"
            icon="add"
            onPress={() => router.push({ pathname: "/add-quote", params: { bookId: book.id } })}
          />
        </View>
      </ScrollView>
    </>
  );
}

/**
 * Kitabın notu (web › BookPanel'deki "Notlar" ile aynı alan; Goodreads yorumu
 * da buraya gelir). Dokununca düzenlenir; boş kaydedilirse not silinir.
 */
function BookNotes({ notes, saving, onSave }: { notes?: string; saving: boolean; onSave: (notes: string | null) => Promise<void> }) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(notes ?? "");

  const start = () => {
    setDraft(notes ?? "");
    setEditing(true);
  };
  const save = async () => {
    await onSave(draft.trim() || null);
    setEditing(false);
  };

  if (editing) {
    return (
      <Glass style={styles.card}>
        <Field
          label={t("book.notes")}
          value={draft}
          onChangeText={setDraft}
          placeholder={t("book.notesPlaceholder")}
          multiline
          autoFocus
          maxLength={10_000}
        />
        <View style={styles.noteActions}>
          <Button title={t("common.cancel")} variant="secondary" compact onPress={() => setEditing(false)} disabled={saving} />
          <Button title={t("common.save")} compact onPress={() => void save()} loading={saving} />
        </View>
      </Glass>
    );
  }

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={notes ? t("book.editNote") : t("book.addNote")} onPress={start}>
      {({ pressed }) => (
        <Glass style={[styles.card, pressed && styles.pressed]}>
          <View style={styles.noteHead}>
            <Txt variant="label" style={styles.muted}>
              {t("book.notes")}
            </Txt>
            <Ionicons name={notes ? "create-outline" : "add"} size={18} color={colors.textMuted} />
          </View>
          {notes ? <Txt variant="body">{notes}</Txt> : <Txt variant="caption">{t("book.addNote")}</Txt>}
        </Glass>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, gap: 18 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 18, paddingHorizontal: 4 },
  hero: { flexDirection: "row", gap: 18, alignItems: "flex-end" },
  heroText: { flex: 1, gap: 6 },
  author: { color: colors.textMuted },
  card: { gap: 14 },
  muted: { color: colors.textMuted },
  statusHead: { flexDirection: "row" },
  statusPress: { flexDirection: "row", alignItems: "center", gap: 6 },
  dates: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, paddingTop: 6 },
  infoRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 },
  facts: {
    flexDirection: "row",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    paddingTop: 14,
  },
  fact: { flex: 1, gap: 4 },
  ratingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  stars: { flexDirection: "row", gap: 6 },
  section: { gap: 12 },
  noteHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  noteActions: { flexDirection: "row", justifyContent: "flex-end", gap: 10 },
  pressed: { opacity: 0.7 },
});
