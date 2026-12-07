/**
 * Katalog araması ile Google Books'u aynı sorgularla karşılaştırır (yalnızca okur).
 *
 *   pnpm --filter @shelfie/api exec tsx src/scripts/catalog/benchmark.ts
 *
 * - Katalog: CATALOG_DATABASE_URL (apps/api/.env) üzerinden doğrudan searchCatalog().
 *   Render katmanı ölçüme girmez; yani "arama arka ucu" karşılaştırması.
 * - Google Books: anahtar GOOGLE_BOOKS_API_KEY ya da apps/web/.env.local içindeki
 *   NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY.
 * Anahtar referrer kısıtlıysa Referer: https://myshelfie.space/ gönderilir (GOOGLE_REFERER ile değişir);
 * GOOGLE_NO_KEY=1 ile anahtarsız denenir.
 * Ölçülen: gecikme (p50/p95), hata sayısı, doğru kitabın ilk 3 sonuçta çıkma oranı.
 */
import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";

import { foldForSearch } from "../../catalog/normalize.js";
import { disconnectCatalog, searchCatalog } from "../../catalog/search.js";

// [aksansız yazılmış sorgu, beklenen başlık]
const TR: [string, string][] = [
  ["suc ve ceza", "Suç ve Ceza"],
  ["kurk mantolu madonna", "Kürk Mantolu Madonna"],
  ["tutunamayanlar", "Tutunamayanlar"],
  ["ince memed", "İnce Memed"],
  ["saatleri ayarlama enstitusu", "Saatleri Ayarlama Enstitüsü"],
  ["kucuk prens", "Küçük Prens"],
  ["calikusu", "Çalıkuşu"],
  ["masumiyet muzesi", "Masumiyet Müzesi"],
  ["benim adim kirmizi", "Benim Adım Kırmızı"],
  ["aylak adam", "Aylak Adam"],
  ["yeraltindan notlar", "Yeraltından Notlar"],
  ["hayvan ciftligi", "Hayvan Çiftliği"],
  ["simyaci", "Simyacı"],
  ["donusum", "Dönüşüm"],
  ["satranc", "Satranç"],
  ["icimizdeki seytan", "İçimizdeki Şeytan"],
  ["sinekli bakkal", "Sinekli Bakkal"],
  ["kuyucakli yusuf", "Kuyucaklı Yusuf"],
  ["beyaz kale", "Beyaz Kale"],
  ["tehlikeli oyunlar", "Tehlikeli Oyunlar"],
];
const EN: [string, string][] = [
  ["pride and prejudice", "Pride and Prejudice"],
  ["crime and punishment", "Crime and Punishment"],
  ["middlemarch", "Middlemarch"],
  ["the great gatsby", "The Great Gatsby"],
  ["to kill a mockingbird", "To Kill a Mockingbird"],
  ["anna karenina", "Anna Karenina"],
];

function googleKey(): string {
  if (process.env.GOOGLE_NO_KEY) return ""; // anahtarsız (anonim kota) dene
  if (process.env.GOOGLE_BOOKS_API_KEY) return process.env.GOOGLE_BOOKS_API_KEY;
  try {
    const m = /NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY=["']?([^"'\s]+)/.exec(
      readFileSync(new URL("../../../../web/.env.local", import.meta.url), "utf8"),
    );
    return m?.[1] ?? "";
  } catch {
    return "";
  }
}

async function google(q: string, key: string): Promise<string[]> {
  const url = new URL("https://www.googleapis.com/books/v1/volumes");
  url.searchParams.set("q", q);
  url.searchParams.set("maxResults", "8");
  if (key) url.searchParams.set("key", key);
  // Web anahtarı genelde HTTP referrer kısıtlıdır; tarayıcıdaki gibi sitenin adresini gönder.
  const res = await fetch(url, { headers: { Referer: process.env.GOOGLE_REFERER ?? "https://myshelfie.space/" } });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new Error(`HTTP ${res.status}${body?.error?.message ? ` — ${body.error.message}` : ""}`);
  }
  const body = (await res.json()) as { items?: { volumeInfo?: { title?: string } }[] };
  return (body.items ?? []).map((i) => i.volumeInfo?.title ?? "");
}

const catalog = async (q: string) => (await searchCatalog(q, 8)).map((b) => b.title);

const pct = (xs: number[], p: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? Math.round(s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)]) : NaN;
};

async function run(name: string, fn: (q: string) => Promise<string[]>, rounds = 2) {
  const cases = [...TR, ...EN];
  await fn("warm up").catch(() => {});
  const times: number[] = [];
  let errors = 0;
  const hits = { tr: 0, en: 0 };
  for (let r = 0; r < rounds; r++) {
    for (const [q, expected] of cases) {
      const t0 = performance.now();
      try {
        const titles = await fn(q);
        times.push(performance.now() - t0);
        if (r === 0) {
          const want = foldForSearch(expected);
          const hit = titles.slice(0, 3).some((t) => foldForSearch(t).includes(want));
          if (hit) hits[TR.some(([x]) => x === q) ? "tr" : "en"]++;
        }
      } catch (e) {
        errors++;
        if (r === 0) console.warn(`  ${name} hata: "${q}" → ${(e as Error).message}`);
      }
    }
  }
  return {
    kaynak: name,
    p50_ms: pct(times, 50),
    p95_ms: pct(times, 95),
    hata: `${errors}/${cases.length * rounds}`,
    tr_ilk3: `${hits.tr}/${TR.length}`,
    en_ilk3: `${hits.en}/${EN.length}`,
  };
}

const key = googleKey();
const results = [await run("MyShelfie katalog", catalog), await run("Google Books", (q) => google(q, key))];
console.table(results);
await disconnectCatalog();
