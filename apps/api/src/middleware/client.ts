import type { NextFunction, Request, Response } from "express";

import { getPrisma } from "../prisma.js";

export type ClientPlatform = "web" | "ios" | "android";

export type ClientInfo = {
  /** İstemcinin X-Client başlığı; tanınmayan değerlerde null. */
  platform: ClientPlatform | null;
  /** X-Signup-Source başlığı (ör. "instagram", "google.com"); yalnızca hesap açılırken kaydedilir. */
  source: string | null;
};

const PLATFORMS = new Set<ClientPlatform>(["web", "ios", "android"]);

/** Küçük harf, rakam, nokta, tire ve alt çizgi; en fazla 64 karakter. Gerisi yok sayılır. */
function cleanSource(value: string | undefined): string | null {
  const source = value?.trim().toLowerCase().slice(0, 64);
  return source && /^[a-z0-9._-]+$/.test(source) ? source : null;
}

/** Her isteğe istemci bilgisini ekler. Başlık yoksa ya da geçersizse alanlar null kalır. */
export function clientInfo(req: Request, _res: Response, next: NextFunction) {
  const platform = req.header("x-client")?.trim().toLowerCase() as ClientPlatform | undefined;

  req.client = {
    platform: platform && PLATFORMS.has(platform) ? platform : null,
    source: cleanSource(req.header("x-signup-source")),
  };
  next();
}

/**
 * Bu sunucu örneğinde kullanıcı+platform için bugün zaten yazıldıysa tekrar
 * veritabanına gidilmez. Sunucu yeniden başlarsa en fazla bir fazla yazma olur.
 */
const touchedToday = new Map<string, string>();

/**
 * Oturumdaki kullanıcının o platformdaki son aktiflik tarihini günde en fazla
 * bir kez günceller. İsteği bekletmez; hata olursa yalnızca loglanır.
 * Kullanıcı satırı henüz yoksa (ilk istek) hiçbir şey yapmaz; satırı
 * ensureUser açar ve son aktiflik tarihini de o yazar.
 */
export function trackActivity(req: Request, _res: Response, next: NextFunction) {
  const platform = req.client?.platform;
  const uid = req.user?.uid;
  if (!platform || !uid) return next();

  const today = new Date().toISOString().slice(0, 10);
  const key = `${uid}:${platform}`;
  if (touchedToday.get(key) === today) return next();
  touchedToday.set(key, today);

  const startOfDay = new Date(`${today}T00:00:00.000Z`);

  getPrisma()
    .user.updateMany({
      where: { id: uid, ...notActiveSince(platform, startOfDay) },
      data: lastActiveData(platform, new Date()),
    })
    .catch((error: unknown) => {
      touchedToday.delete(key);
      console.error("trackActivity failed", error);
    });

  next();
}

/** O platformun son aktiflik alanına yazılacak veri. */
export function lastActiveData(platform: ClientPlatform, at: Date) {
  switch (platform) {
    case "web":
      return { lastWebAt: at };
    case "ios":
      return { lastIosAt: at };
    case "android":
      return { lastAndroidAt: at };
  }
}

/** O platformda hiç görülmemiş ya da verilen andan beri görülmemiş kullanıcılar. */
function notActiveSince(platform: ClientPlatform, since: Date) {
  switch (platform) {
    case "web":
      return { OR: [{ lastWebAt: null }, { lastWebAt: { lt: since } }] };
    case "ios":
      return { OR: [{ lastIosAt: null }, { lastIosAt: { lt: since } }] };
    case "android":
      return { OR: [{ lastAndroidAt: null }, { lastAndroidAt: { lt: since } }] };
  }
}
