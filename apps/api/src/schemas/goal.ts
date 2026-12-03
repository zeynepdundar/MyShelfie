import { z } from "zod";

/** Yıl yol parametresi: makul bir aralıkta tam sayı. */
export const yearSchema = z.coerce.number().int().min(2000).max(2100);

/** Takvim günü (YYYY-MM-DD); UTC gece yarısı olarak saklanır (@db.Date). */
export const daySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Geçersiz tarih (YYYY-MM-DD)")
  .transform((value, ctx) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    // 2026-02-31 gibi taşan tarihleri de reddet
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
      ctx.addIssue({ code: "custom", message: "Geçersiz tarih (YYYY-MM-DD)" });
      return z.NEVER;
    }
    return parsed;
  });

/** Gönderilmeyen alan değişmez; null hedefi kaldırır. İkisi de null olursa hedef silinir. */
export const upsertGoalSchema = z
  .object({
    targetBooks: z.number().int().min(1).max(1000).nullable().optional(),
    weeklyDays: z.number().int().min(1).max(7).nullable().optional(),
  })
  .strict()
  .refine((body) => "targetBooks" in body || "weeklyDays" in body, {
    message: "targetBooks ya da weeklyDays gönderilmeli",
  });

/** Okuma günleri aralığı; en fazla ~1 yıl, sorgu küçük kalsın. */
export const daysQuerySchema = z
  .object({ from: daySchema, to: daySchema })
  .refine((q) => q.from <= q.to, { message: "from, to'dan sonra olamaz" })
  .refine((q) => q.to.getTime() - q.from.getTime() <= 370 * 86_400_000, {
    message: "Aralık en fazla 370 gün olabilir",
  });
