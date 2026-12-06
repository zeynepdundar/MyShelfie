import { Router } from "express";

import { currentUser } from "../middleware/auth.js";
import { param } from "../middleware/params.js";
import { parseBody, parseQuery, requireJson } from "../middleware/validate.js";
import { badRequest } from "../http-error.js";
import { getPrisma } from "../prisma.js";
import { daySchema, daysQuerySchema, upsertGoalSchema, yearSchema } from "../schemas/goal.js";
import { ensureUser } from "../services/users.js";

/* ============================================================================
   Okuma hedefi (yıllık kitap sayısı + haftada kaç gün) ve okuma günleri.

   GET    /api/goals/:year            hedef + o yıl bitirilen kitap sayısı
   PUT    /api/goals/:year            hedefi kur/değiştir (ikisi de null → sil)
   GET    /api/reading-days?from&to   işaretli günler ["2027-01-04", ...]
   PUT    /api/reading-days/:date     günü "okudum" diye işaretle
   DELETE /api/reading-days/:date     işareti kaldır

   Bitirilen kitap sayısı saklanmaz: bitiş tarihi (endDate) o yıl olan
   kitaplardan hesaplanır; kitap kuralıyla (bitiş tarihi = okundu) aynı.
   ========================================================================== */

const dayString = (date: Date) => date.toISOString().slice(0, 10);

function yearParam(raw: string) {
  const parsed = yearSchema.safeParse(raw);
  if (!parsed.success) throw badRequest("Geçersiz yıl");
  return parsed.data;
}

function dayParam(raw: string) {
  const parsed = daySchema.safeParse(raw);
  if (!parsed.success) throw badRequest("Geçersiz tarih (YYYY-MM-DD)");
  return parsed.data;
}

async function goalResponse(userId: string, year: number) {
  const prisma = getPrisma();
  const [goal, finished] = await Promise.all([
    prisma.readingGoal.findUnique({ where: { userId_year: { userId, year } } }),
    prisma.book.count({
      where: {
        userId,
        endDate: {
          gte: new Date(Date.UTC(year, 0, 1)),
          lt: new Date(Date.UTC(year + 1, 0, 1)),
        },
      },
    }),
  ]);

  return {
    year,
    targetBooks: goal?.targetBooks ?? null,
    weeklyDays: goal?.weeklyDays ?? null,
    finished,
  };
}

export const goalsRouter = Router();

goalsRouter.get("/:year", async (req, res) => {
  const user = currentUser(req);
  res.json(await goalResponse(user.uid, yearParam(param(req, "year"))));
});

goalsRouter.put("/:year", requireJson, async (req, res) => {
  const user = currentUser(req);
  const year = yearParam(param(req, "year"));
  const body = parseBody(upsertGoalSchema, req);
  const prisma = getPrisma();
  await ensureUser(user, req.client);

  const where = { userId_year: { userId: user.uid, year } };
  const existing = await prisma.readingGoal.findUnique({ where });
  const targetBooks = "targetBooks" in body ? body.targetBooks ?? null : existing?.targetBooks ?? null;
  const weeklyDays = "weeklyDays" in body ? body.weeklyDays ?? null : existing?.weeklyDays ?? null;

  if (targetBooks === null && weeklyDays === null) {
    // Boş hedef satırı tutmaya gerek yok
    await prisma.readingGoal.deleteMany({ where: { userId: user.uid, year } });
  } else {
    await prisma.readingGoal.upsert({
      where,
      create: { userId: user.uid, year, targetBooks, weeklyDays },
      update: { targetBooks, weeklyDays },
    });
  }

  res.json(await goalResponse(user.uid, year));
});

export const readingDaysRouter = Router();

readingDaysRouter.get("/", async (req, res) => {
  const user = currentUser(req);
  const { from, to } = parseQuery(daysQuerySchema, req);

  const days = await getPrisma().readingDay.findMany({
    where: { userId: user.uid, date: { gte: from, lte: to } },
    select: { date: true },
    orderBy: { date: "asc" },
  });

  res.json({ days: days.map((d: { date: Date }) => dayString(d.date)) });
});

readingDaysRouter.put("/:date", async (req, res) => {
  const user = currentUser(req);
  const date = dayParam(param(req, "date"));
  // Saat dilimi farkına pay: en fazla yarın işaretlenebilir, ileri tarih değil
  if (date.getTime() > Date.now() + 36 * 3_600_000) throw badRequest("İleri bir tarih işaretlenemez");
  await ensureUser(user, req.client);

  await getPrisma().readingDay.upsert({
    where: { userId_date: { userId: user.uid, date } },
    create: { userId: user.uid, date },
    update: {},
  });
  res.status(204).end();
});

readingDaysRouter.delete("/:date", async (req, res) => {
  const user = currentUser(req);
  const date = dayParam(param(req, "date"));
  await getPrisma().readingDay.deleteMany({ where: { userId: user.uid, date } });
  res.status(204).end();
});
