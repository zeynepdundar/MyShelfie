// EN ve TR metin dosyalarının aynı anahtarları taşıdığını doğrular.
// CI'da ve release-verifier'da çalışır: `node scripts/ci/check-i18n.mjs`
//
// Mobilin src/i18n/{en,tr}.ts dosyaları burada yok: tr.ts `Messages` tipini
// taşıdığı için eksik ya da fazla anahtarı zaten typecheck yakalıyor.
import { readFileSync } from "node:fs";

const PAIRS = [
  ["apps/web/messages/en.json", "apps/web/messages/tr.json"],
  // iOS izin metinleri ve uygulama adı (expo-localization)
  ["apps/mobile/locales/app.en.json", "apps/mobile/locales/app.tr.json"],
];

// İç içe nesneyi "a.b.c" biçiminde anahtar yollarına açar.
const keyPaths = (obj, prefix = "") =>
  Object.entries(obj).flatMap(([key, value]) =>
    value && typeof value === "object" && !Array.isArray(value)
      ? keyPaths(value, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );

const load = (path) => new Set(keyPaths(JSON.parse(readFileSync(path, "utf8"))));

let failed = false;
for (const [enPath, trPath] of PAIRS) {
  const en = load(enPath);
  const tr = load(trPath);
  const missingInTr = [...en].filter((k) => !tr.has(k));
  const missingInEn = [...tr].filter((k) => !en.has(k));

  if (missingInTr.length === 0 && missingInEn.length === 0) {
    console.log(`✓ ${enPath} ↔ ${trPath} (${en.size} anahtar)`);
    continue;
  }
  failed = true;
  for (const k of missingInTr) console.error(`✗ ${trPath} içinde eksik: ${k}`);
  for (const k of missingInEn) console.error(`✗ ${enPath} içinde eksik: ${k}`);
}

process.exit(failed ? 1 : 0);
