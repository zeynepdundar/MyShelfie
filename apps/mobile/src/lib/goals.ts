import type { ReadingDays, ReadingGoal, ReadingGoalUpdate } from "@shelfie/types";
import { useCallback, useEffect, useMemo, useState } from "react";

import { apiFetch } from "@/lib/api";

/* ============================================================================
   Okuma hedefi: yıllık kitap sayısı + haftada kaç gün okunacağı.
   API › /api/goals/:year ve /api/reading-days (web ile aynı sözleşme).

   Gün her zaman kullanıcının yerel takvimindeki tarihtir ("YYYY-MM-DD");
   hafta pazartesi başlar. Bitirilen kitap sayısı ekranda kitaplardan
   hesaplanır (bitiş tarihi o yıl olanlar), sunucunun kuralıyla aynı.
   ========================================================================== */

const pad = (n: number) => String(n).padStart(2, "0");

/** Yerel tarih → "YYYY-MM-DD" (toISOString UTC'ye çevirdiği için kullanılmaz). */
export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(date: Date, n: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + n);
  return next;
}

/** Haftanın pazartesisi (yerel saat, gece yarısı). */
export function startOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (d.getDay() + 6) % 7; // pazartesi = 0
  return addDays(d, -offset);
}

/** Bu haftanın 7 günü, pazartesiden pazara. */
export function currentWeek(today = new Date()): Date[] {
  const monday = startOfWeek(today);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** Yıl içinde beklenen ilerleme: hedefin bugüne düşen payı. */
export function expectedByToday(target: number, year: number, today = new Date()): number {
  if (today.getFullYear() < year) return 0;
  if (today.getFullYear() > year) return target;
  const start = new Date(year, 0, 1).getTime();
  const end = new Date(year + 1, 0, 1).getTime();
  return (target * (today.getTime() - start)) / (end - start);
}

/**
 * Üst üste kaç hafta haftalık hedef tutturuldu. Bu hafta henüz bitmediği için
 * yalnızca tutturulduysa sayılır; tutturulmadıysa seri bozulmaz.
 */
export function weekStreak(days: Set<string>, weeklyDays: number, today = new Date(), maxWeeks = 12): number {
  const count = (monday: Date) =>
    Array.from({ length: 7 }, (_, i) => dayKey(addDays(monday, i))).filter((key) => days.has(key)).length;

  const thisMonday = startOfWeek(today);
  let streak = count(thisMonday) >= weeklyDays ? 1 : 0;
  for (let w = 1; w <= maxWeeks; w++) {
    if (count(addDays(thisMonday, -7 * w)) >= weeklyDays) streak++;
    else break;
  }
  return streak;
}

/** Seri hesabı için geriye bakılan hafta sayısı (+ bu hafta). */
const HISTORY_WEEKS = 12;

export function useReadingGoal(year: number) {
  const [goal, setGoal] = useState<ReadingGoal | null>(null);
  const [days, setDays] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const range = useMemo(() => {
    const today = new Date();
    return { from: dayKey(addDays(startOfWeek(today), -7 * HISTORY_WEEKS)), to: dayKey(addDays(today, 1)) };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [nextGoal, nextDays] = await Promise.all([
        apiFetch<ReadingGoal>(`/api/goals/${year}`),
        apiFetch<ReadingDays>(`/api/reading-days?from=${range.from}&to=${range.to}`),
      ]);
      setGoal(nextGoal);
      setDays(new Set(nextDays.days));
    } catch (reason) {
      setError(reason);
    } finally {
      setLoading(false);
    }
  }, [year, range]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateGoal = useCallback(
    async (update: ReadingGoalUpdate) => {
      const saved = await apiFetch<ReadingGoal>(`/api/goals/${year}`, { method: "PUT", body: update });
      setGoal(saved);
      return saved;
    },
    [year]
  );

  /** İyimser: hemen işaretler, istek başarısız olursa geri alır. */
  const toggleDay = useCallback(
    async (key: string) => {
      const wasOn = days.has(key);
      const flip = (on: boolean) =>
        setDays((prev) => {
          const next = new Set(prev);
          if (on) next.add(key);
          else next.delete(key);
          return next;
        });

      flip(!wasOn);
      try {
        await apiFetch<void>(`/api/reading-days/${key}`, { method: wasOn ? "DELETE" : "PUT" });
      } catch (reason) {
        flip(wasOn);
        throw reason;
      }
    },
    [days]
  );

  return { goal, days, loading, error, reload: load, updateGoal, toggleDay };
}
