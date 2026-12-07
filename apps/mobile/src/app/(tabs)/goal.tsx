import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { Glass } from "@/components/Glass";
import { StatsView } from "@/components/progress/StatsView";
import { RecapEntry } from "@/components/recap/RecapEntry";
import { ErrorState, Loading } from "@/components/States";
import { Txt } from "@/components/Txt";
import { useI18n, type MessageKey } from "@/i18n";
import { currentWeek, dayKey, expectedByToday, useReadingGoal, weekStreak } from "@/lib/goals";
import { useBooks } from "@/providers/BooksProvider";
import { colors, fonts, radius, TAB_BAR_SPACE } from "@/theme";

const DAY_LABELS: MessageKey[] = [
  "goal.days.mon",
  "goal.days.tue",
  "goal.days.wed",
  "goal.days.thu",
  "goal.days.fri",
  "goal.days.sat",
  "goal.days.sun",
];

const DEFAULT_TARGET = 12;
const DEFAULT_WEEKLY = 3;

/**
 * Okuma hedefi: yıllık kitap hedefi ve haftalık okuma günleri tek ekranda.
 * Aralık'ta gelecek yılın hedefi de kurulabilir (yıl seçici: bu yıl / gelecek yıl).
 */
export default function Goal() {
  const { t, locale } = useI18n();
  /** Tekil/çoğul: count 1 ise "<key>One" anahtarı (TR'de ikisi aynı metin). */
  const tp = (key: string, count: number, params: Record<string, string | number> = {}) =>
    t((count === 1 ? `${key}One` : key) as MessageKey, { count, ...params });
  const insets = useSafeAreaInsets();
  const { books } = useBooks();

  const thisYear = new Date().getFullYear();
  const [view, setView] = useState<"goal" | "stats">("goal");
  const [year, setYear] = useState(thisYear);
  // İstatistikte varsayılan: Ocak'ta geçen yıl (yıl yeni başladı), diğer aylarda bu yıl
  const [statsYear, setStatsYear] = useState(() => (new Date().getMonth() === 0 ? thisYear - 1 : thisYear));
  const { goal, days, loading, error, reload, updateGoal, toggleDay } = useReadingGoal(year);

  const [editing, setEditing] = useState(false);
  const [draftTarget, setDraftTarget] = useState(DEFAULT_TARGET);
  const [draftWeekly, setDraftWeekly] = useState(DEFAULT_WEEKLY);
  const [saving, setSaving] = useState(false);

  // Bitirilen kitaplar kitaplardan hesaplanır: anında güncel, sunucu kuralıyla aynı
  const finished = useMemo(
    () => books.filter((b) => (b.endDate ?? b.dateRead ?? "").startsWith(String(year))).length,
    [books, year]
  );

  // İstatistik yıl seçicisi: kitap bitirilen son yıllar ve bu yıl (en fazla 3)
  const statsYears = useMemo(() => {
    const years = new Set<number>([thisYear, statsYear]);
    for (const b of books) {
      const y = Number((b.endDate ?? b.dateRead ?? "").slice(0, 4));
      if (y) years.add(y);
    }
    const recent = [...years].sort((a, b) => b - a).slice(0, 3);
    if (!recent.includes(statsYear)) recent[recent.length - 1] = statsYear;
    return recent.sort((a, b) => a - b);
  }, [books, thisYear, statsYear]);

  const target = goal?.targetBooks ?? null;
  const weekly = goal?.weeklyDays ?? null;
  const hasGoal = target !== null || weekly !== null;
  const isFutureYear = year > thisYear;

  const week = useMemo(() => currentWeek(), []);
  const todayKey = dayKey(new Date());
  const doneThisWeek = week.filter((d) => days.has(dayKey(d))).length;
  const streak = weekly ? weekStreak(days, weekly) : 0;
  const weekDone = weekly !== null && doneThisWeek >= weekly;

  /** Gelecek bir güne dokununca kısa açıklama (ileri tarih işaretlenemez). */
  const [futureNote, setFutureNote] = useState<string | null>(null);
  useEffect(() => {
    if (!futureNote) return;
    const timer = setTimeout(() => setFutureNote(null), 2800);
    return () => clearTimeout(timer);
  }, [futureNote]);

  const openEditor = () => {
    setDraftTarget(target ?? DEFAULT_TARGET);
    setDraftWeekly(weekly ?? DEFAULT_WEEKLY);
    setEditing(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      await updateGoal({ targetBooks: draftTarget, weeklyDays: draftWeekly });
      setEditing(false);
    } catch {
      Alert.alert(t("goal.saveError"));
    } finally {
      setSaving(false);
    }
  };

  const onToggle = (key: string) => {
    toggleDay(key).catch(() => Alert.alert(t("goal.saveError")));
  };

  const paceText = () => {
    if (!target) return null;
    if (isFutureYear) return t("goal.startsOn", { year });
    if (finished >= target) return t("goal.reached");
    const diff = Math.round(finished - expectedByToday(target, year));
    if (diff > 0) return tp("goal.ahead", diff);
    if (diff < 0) return tp("goal.behind", -diff);
    return t("goal.onTrack");
  };

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 12, paddingBottom: insets.bottom + TAB_BAR_SPACE },
      ]}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void reload()} tintColor={colors.accentInk} />}
    >
      <View style={styles.head}>
        <Txt variant="eyebrow">{t("goal.eyebrow")}</Txt>
        <View style={styles.yearRow}>
          <Txt variant="title">{t("goal.title", { year: view === "goal" ? year : statsYear })}</Txt>
          {view === "goal" ? (
            // Bu yıl / gelecek yıl: Aralık'ta yeni yıl hedefi önceden kurulabilsin
            <View style={styles.yearSwitch}>
              <YearChip label={String(thisYear)} active={year === thisYear} onPress={() => setYear(thisYear)} />
              <YearChip label={String(thisYear + 1)} active={year === thisYear + 1} onPress={() => setYear(thisYear + 1)} />
            </View>
          ) : (
            <View style={styles.yearSwitch}>
              {statsYears.map((y) => (
                <YearChip key={y} label={String(y)} active={statsYear === y} onPress={() => setStatsYear(y)} />
              ))}
            </View>
          )}
        </View>
      </View>

      {/* Hedef | İstatistik */}
      <View style={styles.segment} accessibilityRole="tablist">
        {(["goal", "stats"] as const).map((key) => {
          const on = view === key;
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => setView(key)}
              style={[styles.segmentItem, on && styles.segmentItemOn]}
            >
              <Txt style={[styles.segmentText, on && styles.segmentTextOn]}>{t(key === "goal" ? "progress.goal" : "progress.stats")}</Txt>
            </Pressable>
          );
        })}
      </View>

      {view === "stats" ? (
        <StatsView books={books} year={statsYear} />
      ) : loading && !goal ? (
        <Loading />
      ) : error && !goal ? (
        <ErrorState error={error} onRetry={() => void reload()} />
      ) : editing ? (
        <Glass style={styles.editor}>
          <Txt variant="heading">{t("goal.editTitle", { year })}</Txt>

          <View style={styles.editorBlock}>
            <Txt variant="label">{t("goal.yearlyLabel")}</Txt>
            <View style={styles.stepper}>
              <StepButton icon="remove" label={t("goal.less")} onPress={() => setDraftTarget((n) => Math.max(1, n - 1))} />
              <Txt style={styles.stepValue}>{draftTarget}</Txt>
              <StepButton icon="add" label={t("goal.more")} onPress={() => setDraftTarget((n) => Math.min(1000, n + 1))} />
            </View>
            <Txt variant="caption">{tp("goal.perMonth", Math.max(1, Math.round(draftTarget / 12)))}</Txt>
          </View>

          <View style={styles.editorBlock}>
            <Txt variant="label">{t("goal.weeklyLabel")}</Txt>
            <View style={styles.weeklyChips}>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <Pressable
                  key={n}
                  onPress={() => setDraftWeekly(n)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: draftWeekly === n }}
                  accessibilityLabel={tp("goal.daysPerWeek", n)}
                  style={[styles.weeklyChip, draftWeekly === n && styles.weeklyChipOn]}
                >
                  <Txt style={[styles.weeklyChipText, draftWeekly === n && styles.weeklyChipTextOn]}>{n}</Txt>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.editorActions}>
            <Button title={t("common.cancel")} variant="ghost" onPress={() => setEditing(false)} />
            <Button title={t("goal.save")} loading={saving} onPress={() => void save()} />
          </View>
        </Glass>
      ) : !hasGoal ? (
        <Glass style={styles.empty}>
          <Ionicons name="flag-outline" size={28} color={colors.accentInk} />
          <Txt variant="heading" style={styles.center}>
            {t("goal.emptyTitle", { year })}
          </Txt>
          <Txt variant="caption" style={styles.center}>
            {t("goal.emptyBody")}
          </Txt>
          <Button title={t("goal.set")} icon="flag" onPress={openEditor} />
        </Glass>
      ) : (
        <>
          {target !== null && (
            <View style={styles.yearCard}>
              <View style={styles.yearCardTop}>
                <Txt style={styles.bigNumber}>
                  {finished}
                  <Txt style={styles.bigNumberOf}> / {tp("goal.books", target)}</Txt>
                </Txt>
                <Pressable onPress={openEditor} accessibilityRole="button" style={styles.editButton} hitSlop={6}>
                  <Txt style={styles.editButtonText}>{t("goal.edit")}</Txt>
                </Pressable>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${Math.min(100, (finished / target) * 100)}%` }]} />
              </View>
              <Txt style={styles.pace}>{paceText()}</Txt>
            </View>
          )}

          {weekly !== null && !isFutureYear && (
            <Glass style={styles.weekCard}>
              <View style={styles.weekHead}>
                <Txt variant="heading">{t("goal.thisWeek")}</Txt>
                <Txt variant="caption">
                  <Txt style={styles.weekCount}>{doneThisWeek}</Txt> / {tp("goal.daysPerWeek", weekly)}
                </Txt>
              </View>
              {/* Günler bir plan değil, yoklama: okudukça işaretlenir */}
              <Txt variant="caption" style={weekDone ? styles.weekDone : undefined}>
                {weekDone ? t("goal.weekDone") : tp("goal.tapHint", weekly)}
              </Txt>

              <View style={styles.days}>
                {week.map((date, i) => {
                  const key = dayKey(date);
                  const on = days.has(key);
                  const isToday = key === todayKey;
                  const isFuture = key > todayKey;
                  return (
                    <Pressable
                      key={key}
                      onPress={() =>
                        isFuture
                          ? setFutureNote(t("goal.futureDay", { day: date.toLocaleDateString(locale, { weekday: "long" }) }))
                          : onToggle(key)
                      }
                      accessibilityRole="button"
                      accessibilityState={{ selected: on, disabled: isFuture }}
                      accessibilityLabel={`${t(DAY_LABELS[i])}${on ? `, ${t("goal.read")}` : ""}`}
                      style={[styles.day, on && styles.dayOn, isToday && !on && styles.dayToday, isFuture && styles.dayFuture]}
                    >
                      <Txt style={[styles.dayLabel, on && styles.dayLabelOn]}>{t(DAY_LABELS[i])}</Txt>
                      {on ? (
                        <Ionicons name="checkmark" size={16} color={colors.textOnDark} />
                      ) : (
                        <Txt style={styles.dayDot}>·</Txt>
                      )}
                    </Pressable>
                  );
                })}
              </View>

              {futureNote ? (
                <Txt variant="caption" accessibilityLiveRegion="polite" style={styles.futureNote}>
                  {futureNote}
                </Txt>
              ) : null}

              {streak > 1 && (
                <View style={styles.streak}>
                  <View style={styles.streakDot} />
                  <Txt variant="caption">{t("goal.streak", { count: streak })}</Txt>
                </View>
              )}
            </Glass>
          )}

          {target === null && (
            <Button title={t("goal.addYearly")} variant="secondary" icon="add" onPress={openEditor} />
          )}
          {weekly === null && target !== null && (
            <Button title={t("goal.addWeekly")} variant="secondary" icon="add" onPress={openEditor} />
          )}
        </>
      )}

      {/* Sezonda (1 Aralık – 15 Ocak) yıl özeti girişi */}
      <RecapEntry books={books} />
    </ScrollView>
  );
}

function YearChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.yearChip, active && styles.yearChipOn]}
      hitSlop={4}
    >
      <Txt style={[styles.yearChipText, active && styles.yearChipTextOn]}>{label}</Txt>
    </Pressable>
  );
}

function StepButton({
  icon,
  label,
  onPress,
}: {
  icon: "add" | "remove";
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.stepButton} hitSlop={6}>
      <Ionicons name={icon} size={22} color={colors.accentInk} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, gap: 14 },
  head: { gap: 6, marginBottom: 4 },
  yearRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  yearSwitch: { flexDirection: "row", gap: 4, backgroundColor: colors.control, borderRadius: radius.pill, padding: 3 },
  yearChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, minHeight: 32, justifyContent: "center" },
  yearChipOn: { backgroundColor: colors.sand },
  segment: { flexDirection: "row", gap: 4, padding: 3, backgroundColor: colors.sand, borderRadius: radius.pill },
  segmentItem: { flex: 1, minHeight: 38, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  segmentItemOn: {
    backgroundColor: colors.glass,
    shadowColor: "#5a2134",
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  segmentText: { fontFamily: fonts.sansMedium, fontSize: 14, color: colors.textMuted },
  segmentTextOn: { fontFamily: fonts.sansSemiBold, color: colors.burgundy },
  yearChipText: { fontFamily: fonts.sansMedium, fontSize: 13, color: colors.textMuted },
  yearChipTextOn: { color: colors.text },
  center: { textAlign: "center" },

  empty: { alignItems: "center", gap: 10, paddingVertical: 28 },

  yearCard: { backgroundColor: colors.burgundy, borderRadius: radius.lg, padding: 20, gap: 14 },
  yearCardTop: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 },
  bigNumber: { fontFamily: fonts.serif, fontSize: 44, lineHeight: 50, color: colors.textOnDark },
  bigNumberOf: { fontFamily: fonts.serifRegular, fontSize: 20, color: colors.textOnDarkMuted },
  editButton: {
    borderWidth: 1,
    borderColor: "rgba(254, 249, 244, 0.35)",
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    minHeight: 36,
    justifyContent: "center",
  },
  editButtonText: { fontFamily: fonts.sansMedium, fontSize: 13, color: colors.textOnDark },
  track: { height: 8, borderRadius: radius.pill, backgroundColor: "rgba(254, 249, 244, 0.18)", overflow: "hidden" },
  fill: { height: "100%", borderRadius: radius.pill, backgroundColor: colors.yellow400 },
  pace: { fontFamily: fonts.sans, fontSize: 13, color: "rgba(254, 249, 244, 0.8)" },

  weekCard: { gap: 6 },
  weekHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  weekCount: { fontFamily: fonts.sansSemiBold, color: colors.accentInk },
  days: { flexDirection: "row", gap: 6, marginTop: 10 },
  day: {
    flex: 1,
    minHeight: 56,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.edge,
    backgroundColor: colors.cream,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  dayOn: { backgroundColor: colors.burgundy, borderColor: colors.burgundy },
  dayToday: { borderColor: colors.yellow400, borderWidth: 1.5 },
  dayFuture: { opacity: 0.45 },
  futureNote: { marginTop: 10, textAlign: "center" },
  weekDone: { color: colors.accentInk, fontFamily: fonts.sansSemiBold },
  dayLabel: { fontFamily: fonts.sansSemiBold, fontSize: 11, color: colors.textMuted },
  dayLabelOn: { color: colors.textOnDark },
  dayDot: { fontSize: 16, lineHeight: 16, color: colors.textFaint },
  streak: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10 },
  streakDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.yellow400 },

  editor: { gap: 18 },
  editorBlock: { gap: 10 },
  stepper: { flexDirection: "row", alignItems: "center", gap: 18 },
  stepButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  stepValue: { fontFamily: fonts.serif, fontSize: 34, lineHeight: 40, color: colors.accentInk, minWidth: 64, textAlign: "center" },
  weeklyChips: { flexDirection: "row", gap: 6 },
  weeklyChip: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.edge,
    alignItems: "center",
    justifyContent: "center",
  },
  weeklyChipOn: { backgroundColor: colors.burgundy, borderColor: colors.burgundy },
  weeklyChipText: { fontFamily: fonts.sansSemiBold, fontSize: 15, color: colors.text },
  weeklyChipTextOn: { color: colors.textOnDark },
  editorActions: { flexDirection: "row", justifyContent: "flex-end", gap: 8 },
});
