/** GET/PUT /api/goals/:year yanıtı. */
export interface ReadingGoal {
  year: number;
  /** Yıllık kitap hedefi; null = konmamış. */
  targetBooks: number | null;
  /** Haftada kaç gün okunmak isteniyor (1–7); null = konmamış. */
  weeklyDays: number | null;
  /** O yıl bitirilen kitap sayısı (bitiş tarihine göre, sunucu hesaplar). */
  finished: number;
}

/** PUT /api/goals/:year gövdesi; gönderilmeyen alan değişmez, null kaldırır. */
export interface ReadingGoalUpdate {
  targetBooks?: number | null;
  weeklyDays?: number | null;
}

/** GET /api/reading-days yanıtı: işaretli günler, "YYYY-MM-DD". */
export interface ReadingDays {
  days: string[];
}
