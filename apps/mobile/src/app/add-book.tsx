import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { BookCover } from "@/components/BookCover";
import { Button } from "@/components/Button";
import { Chips } from "@/components/Chips";
import { Field } from "@/components/Field";
import { ModalHeader } from "@/components/ModalHeader";
import { Txt } from "@/components/Txt";
import { useI18n } from "@/i18n";
import { statusPatch, today, type BookStatusKey } from "@/lib/bookStatus";
import { DateField } from "@/components/DateField";
import { type BookSearchResult, hasBookSearch, searchBooks } from "@/lib/bookSearch";
import { GoogleBooksError } from "@/lib/googleBooks";
import { useBooks } from "@/providers/BooksProvider";
import { colors, radius } from "@/theme";

interface Draft {
  title: string;
  author: string;
  pages: string;
  coverUrl?: string;
  isbn?: string;
  publishedYear?: number;
}

const EMPTY: Draft = { title: "", author: "", pages: "" };

export default function AddBook() {
  const { t } = useI18n();
  const { addBook } = useBooks();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<BookSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [draft, setDraft] = useState<Draft | null>(hasBookSearch ? null : EMPTY);
  const [status, setStatus] = useState<BookStatusKey>("inProgress");
  // Okunuyor: başlangıç bugün (değiştirilebilir). Okundu: bitiş zorunlu (bugün),
  // başlangıç isteğe bağlı. İstatistik, hedef ve yıllık özet bitiş tarihine bakar.
  const [startDate, setStartDate] = useState<string | null>(today());
  const [endDate, setEndDate] = useState<string>(today());

  /** Okundu'ya geçince dokunulmamış "bugün" başlangıcı boşalt (isteğe bağlı alan);
      Okunuyor'a geçince boşsa bugünü koy. */
  const changeStatus = (next: BookStatusKey) => {
    setStatus(next);
    if (next === "completed" && startDate === today()) setStartDate(null);
    if (next === "inProgress" && !startDate) setStartDate(today());
  };
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Yazmayı bırakınca ara (400 ms).
  useEffect(() => {
    const q = query.trim();
    if (!hasBookSearch || q.length < 2) {
      setResults([]);
      setSearched(false);
      setSearchError(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const items = await searchBooks(q);
        if (!cancelled) setResults(items);
      } catch (error) {
        if (!cancelled) {
          setResults([]);
          setSearchError(
            error instanceof GoogleBooksError && error.isKeyProblem
              ? t("addBook.keyRejected")
              : t("addBook.searchError")
          );
        }
      } finally {
        if (!cancelled) {
          setSearching(false);
          setSearched(true);
        }
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const pick = (item: BookSearchResult) =>
    setDraft({
      title: item.title,
      author: item.authors.join(", "),
      pages: item.pages ? String(item.pages) : "",
      coverUrl: item.coverUrl,
      isbn: item.isbn,
      publishedYear: item.publishedYear,
    });

  const save = async () => {
    if (!draft || !draft.title.trim() || !draft.author.trim()) {
      setError(t("addBook.required"));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const flags = statusPatch(status, {});
      await addBook({
        title: draft.title.trim(),
        author: draft.author.trim(),
        pages: Number.parseInt(draft.pages, 10) || 0,
        coverUrl: draft.coverUrl,
        isbn: draft.isbn,
        publishedYear: draft.publishedYear,
        isCompleted: flags.isCompleted ?? false,
        wantToRead: flags.wantToRead ?? false,
        isFavorite: false,
        startDate:
          status === "inProgress"
            ? startDate ?? today()
            : status === "completed"
              ? startDate ?? undefined
              : undefined,
        endDate: status === "completed" ? endDate : undefined,
      });
      router.back();
    } catch {
      setError(t("common.error"));
      setSaving(false);
    }
  };

  const statusOptions: { value: BookStatusKey; label: string }[] = [
    { value: "inProgress", label: t("status.inProgress") },
    { value: "wantToRead", label: t("status.wantToRead") },
    { value: "completed", label: t("status.completed") },
  ];

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ModalHeader title={t("addBook.title")} />

        {draft ? (
          <View style={styles.form}>
            <View style={styles.preview}>
              <BookCover uri={draft.coverUrl} title={draft.title || "?"} width={72} />
              {hasBookSearch ? (
                <Button
                  title={t("common.cancel")}
                  variant="ghost"
                  compact
                  icon="arrow-back"
                  onPress={() => {
                    setDraft(null);
                    setError(null);
                  }}
                />
              ) : null}
            </View>
            <Field
              label={t("addBook.titleLabel")}
              value={draft.title}
              onChangeText={(title) => setDraft({ ...draft, title })}
            />
            <Field
              label={t("addBook.authorLabel")}
              value={draft.author}
              onChangeText={(author) => setDraft({ ...draft, author })}
            />
            <Field
              label={t("addBook.pagesLabel")}
              hint={t("common.optional")}
              value={draft.pages}
              keyboardType="number-pad"
              onChangeText={(pages) => setDraft({ ...draft, pages: pages.replace(/\D/g, "") })}
            />
            <View style={styles.statusBlock}>
              <Txt variant="label">{t("addBook.statusLabel")}</Txt>
              <View style={styles.statusRow}>
                <Chips scroll={false} options={statusOptions} value={status} onChange={changeStatus} />
              </View>
            </View>

            {status === "inProgress" && (
              <DateField label={t("dates.startedOn")} value={startDate} onChange={setStartDate} />
            )}
            {status === "completed" && (
              <View>
                <DateField
                  label={t("dates.finishedOn")}
                  value={endDate}
                  onChange={(next) => {
                    setEndDate(next);
                    // Bitiş başlangıçtan önceye çekilirse başlangıç da o güne gelir
                    if (startDate && next < startDate) setStartDate(next);
                  }}
                />
                <DateField
                  label={t("dates.startedOn")}
                  value={startDate}
                  placeholder={t("dates.addOptional")}
                  onChange={(next) => {
                    setStartDate(next);
                    if (next > endDate) setEndDate(next);
                  }}
                />
              </View>
            )}

            {error ? <Txt style={styles.error}>{error}</Txt> : null}
            <Button title={t("addBook.add")} onPress={save} loading={saving} />
          </View>
        ) : (
          <View style={styles.form}>
            <Field
              value={query}
              onChangeText={setQuery}
              placeholder={t("addBook.searchPlaceholder")}
              autoFocus
              autoCorrect={false}
              returnKeyType="search"
            />

            {searching ? (
              <View style={styles.searching}>
                <ActivityIndicator color={colors.accentInk} />
                <Txt variant="caption">{t("addBook.searching")}</Txt>
              </View>
            ) : null}

            {searchError ? <Txt style={styles.error}>{searchError}</Txt> : null}

            {!searching && searched && !searchError && results.length === 0 ? (
              <Txt variant="caption">{t("addBook.noResults")}</Txt>
            ) : null}

            {results.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => pick(item)}
                style={({ pressed }) => [styles.result, pressed && { backgroundColor: colors.controlPressed }]}
              >
                <BookCover uri={item.coverUrl} title={item.title} width={44} />
                <View style={styles.resultText}>
                  <Txt variant="label" numberOfLines={2}>
                    {item.title}
                  </Txt>
                  <Txt variant="caption" numberOfLines={1}>
                    {item.authors.join(", ") || "—"}
                  </Txt>
                </View>
                <Ionicons name="add-circle" size={24} color={colors.accentInk} />
              </Pressable>
            ))}

            <Button
              title={t("addBook.manual")}
              variant="secondary"
              icon="create-outline"
              onPress={() => setDraft({ ...EMPTY, title: query.trim() })}
            />
          </View>
        )}

        {!hasBookSearch ? <Txt variant="caption">{t("addBook.noKey")}</Txt> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 20, gap: 16 },
  form: { gap: 14 },
  preview: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  statusBlock: { gap: 8 },
  statusRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  searching: { flexDirection: "row", alignItems: "center", gap: 10 },
  result: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderRadius: radius.md,
    backgroundColor: colors.control,
  },
  resultText: { flex: 1, gap: 2 },
  error: { color: colors.danger },
});
