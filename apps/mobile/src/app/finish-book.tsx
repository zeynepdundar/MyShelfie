import { Ionicons } from "@expo/vector-icons";
import type { ReadingGoal } from "@shelfie/types";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Button } from "@/components/Button";
import { DateField } from "@/components/DateField";
import { ModalHeader } from "@/components/ModalHeader";
import { Txt } from "@/components/Txt";
import { useI18n } from "@/i18n";
import { apiFetch } from "@/lib/api";
import { today } from "@/lib/bookStatus";
import { useBooks } from "@/providers/BooksProvider";
import { colors, radius } from "@/theme";

/**
 * "Bitirdim" penceresi: kitabı okundu yapar. Bitiş günü (bugün, değiştirilebilir),
 * isteğe bağlı puan ve ardından alıntı ekleme. Kitabı bitirmek uygulamanın en
 * güzel anı: hedefteki ilerleme de burada gösterilir.
 */
export default function FinishBook() {
  const { t } = useI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { books, getBook, updateBook } = useBooks();
  const book = getBook(id);

  const [endDate, setEndDate] = useState(today());
  const [rating, setRating] = useState<number | null>(book?.rating ?? null);
  const [saving, setSaving] = useState(false);
  const [goalTarget, setGoalTarget] = useState<number | null>(null);
  /** Bitiş başlangıçtan önceye çekildiyse başlangıç da o güne çekilir. */
  const [startMovedTo, setStartMovedTo] = useState<string | null>(null);

  const year = Number(endDate.slice(0, 4));

  // Hedef varsa "2026 hedefinde 4/20" satırı için (yoksa satır görünmez)
  useEffect(() => {
    let cancelled = false;
    apiFetch<ReadingGoal>(`/api/goals/${year}`)
      .then((goal) => !cancelled && setGoalTarget(goal.targetBooks))
      .catch(() => !cancelled && setGoalTarget(null));
    return () => {
      cancelled = true;
    };
  }, [year]);

  // Bu kitapla birlikte o yıl bitirilen kitap sayısı
  const finishedWithThis = useMemo(
    () =>
      books.filter((b) => b.id !== id && (b.endDate ?? b.dateRead ?? "").startsWith(String(year))).length + 1,
    [books, id, year]
  );

  // Kitap silinmişse (başka cihazdan) pencere boş kalır; kullanıcı kapatır
  if (!book) return null;

  const save = async (thenQuote: boolean) => {
    setSaving(true);
    try {
      await updateBook(book.id, {
        isCompleted: true,
        wantToRead: false,
        endDate,
        dateRead: endDate,
        ...(startMovedTo ? { startDate: startMovedTo } : {}),
        ...(rating ? { rating } : {}),
      });
      if (thenQuote) router.replace({ pathname: "/add-quote", params: { bookId: book.id } });
      else router.back();
    } catch {
      Alert.alert(t("common.error"));
      setSaving(false);
    }
  };

  return (
    // Kaydırılabilir: takvim açılınca küçük ekranlarda da düğmelere ulaşılsın
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <ModalHeader title={t("finish.title")} subtitle={book.title} />

      {/* Başlangıçtan önceki günler kilitlenmez: seçilirse başlangıç da o güne çekilir */}
      <DateField
        label={t("dates.finishedOn")}
        value={endDate}
        onChange={(next) => {
          setEndDate(next);
          const start = book.startDate?.slice(0, 10);
          setStartMovedTo(start && next < start ? next : null);
        }}
      />
      {startMovedTo ? <Txt variant="caption">{t("dates.startMoved")}</Txt> : null}

      <View style={styles.ratingRow}>
        <Txt variant="label">{t("finish.rating")}</Txt>
        <View style={styles.stars}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable
              key={n}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`${n}/5`}
              accessibilityState={{ selected: rating === n }}
              onPress={() => setRating(rating === n ? null : n)}
            >
              <Ionicons
                name={(rating ?? 0) >= n ? "star" : "star-outline"}
                size={30}
                color={(rating ?? 0) >= n ? colors.yellow400 : colors.textFaint}
              />
            </Pressable>
          ))}
        </View>
      </View>

      {goalTarget ? (
        <View style={styles.goal}>
          <Ionicons name="flag" size={16} color={colors.accentInk} />
          <Txt variant="caption" style={styles.goalText}>
            {t("finish.goal", { year, done: finishedWithThis, target: goalTarget })}
          </Txt>
        </View>
      ) : null}

      <View style={styles.actions}>
        <Button title={t("finish.save")} icon="checkmark" onPress={() => void save(false)} loading={saving} />
        <Button
          title={t("finish.saveAndQuote")}
          variant="secondary"
          icon="chatbubble-ellipses-outline"
          onPress={() => void save(true)}
          disabled={saving}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingBottom: 36, gap: 18 },
  ratingRow: { gap: 10 },
  stars: { flexDirection: "row", gap: 10 },
  goal: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(231, 184, 91, 0.2)",
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  goalText: { color: colors.text, flex: 1 },
  actions: { gap: 10 },
});
