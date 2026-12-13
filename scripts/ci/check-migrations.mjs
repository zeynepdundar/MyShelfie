// Yeni Prisma migration'larında yıkıcı değişiklik arar (CLAUDE.md › Kural 4).
// Kullanım: node scripts/ci/check-migrations.mjs <base-sha>
//
// Yalnızca <base-sha>'dan beri eklenen migration'lara bakar:
// - Var olan bir migration değiştirilmiş ya da silinmişse: hata. Prod'a uygulanmış
//   migration'ın checksum'u tutmaz, `migrate deploy` prod'da durur.
// - Yeni migration'da DROP / RENAME / tip değişikliği / mevcut kolona NOT NULL /
//   varsayılansız NOT NULL kolon ekleme varsa: hata.
//
// Bilinçli "sil" adımı (iki release'lik planın ikincisi), db-guardian GEÇER dedikten
// sonra, migration.sql'e şu satır eklenerek geçirilir:
//   -- shelfie: destructive-ok
// O zaman bulgular hata değil uyarı olarak yazılır.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const MIGRATIONS = "apps/api/prisma/migrations";
const OK_MARKER = /^--\s*shelfie:\s*destructive-ok\s*$/im;

const base = process.argv[2];
if (!base || /^0+$/.test(base)) {
  // Yeni branch'in ilk push'u vb.: karşılaştıracak taban yok.
  console.log("Taban commit yok, migration kontrolü atlandı.");
  process.exit(0);
}

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();

// name-status: "A\tpath", "M\tpath", "R100\teski\tyeni"
const changes = git("diff", "--name-status", `${base}...HEAD`, "--", MIGRATIONS)
  .split("\n")
  .filter(Boolean)
  .map((line) => line.split("\t"));

const RULES = [
  [/\bDROP\s+(TABLE|COLUMN|TYPE|SCHEMA)\b/i, "tablo/kolon/tip siliniyor"],
  [/\bRENAME\b/i, "yeniden adlandırma"],
  [/\bALTER\s+COLUMN\b[^;]*\b(SET\s+DATA\s+)?TYPE\b/i, "kolon tipi değişiyor"],
  [/\bSET\s+NOT\s+NULL\b/i, "mevcut kolona NOT NULL"],
  [/\b(TRUNCATE|DELETE\s+FROM)\b/i, "veri siliniyor"],
];

// Yorumları atar, ifadelere ve ALTER TABLE içindeki virgüllü alt komutlara böler.
const clauses = (sql) =>
  sql
    .replace(/--.*$/gm, "")
    .split(";")
    .flatMap((stmt) => stmt.split(/,\s*(?=(ADD|DROP|ALTER|RENAME)\b)/i))
    .map((s) => s?.replace(/\s+/g, " ").trim())
    .filter((s) => s && !/^(ADD|DROP|ALTER|RENAME)$/i.test(s));

let errors = 0;
let warnings = 0;

for (const [status, ...paths] of changes) {
  const path = paths.at(-1);
  if (!path.endsWith("migration.sql")) continue;

  if (status !== "A") {
    console.error(`✗ ${paths.join(" → ")}: var olan migration değiştirilmiş (${status}). Yeni migration ekle.`);
    errors++;
    continue;
  }

  const sql = readFileSync(path, "utf8");
  const allowed = OK_MARKER.test(sql);
  const findings = [];

  for (const clause of clauses(sql)) {
    for (const [pattern, reason] of RULES) {
      if (pattern.test(clause)) findings.push(`${reason}: ${clause.slice(0, 120)}`);
    }
    // CREATE TABLE içindeki NOT NULL sorun değil; var olan tabloya
    // varsayılansız NOT NULL kolon eklemek dolu tabloda patlar.
    if (/\bADD\s+COLUMN\b/i.test(clause) && /\bNOT\s+NULL\b/i.test(clause) && !/\bDEFAULT\b/i.test(clause)) {
      findings.push(`varsayılansız NOT NULL kolon: ${clause.slice(0, 120)}`);
    }
  }

  if (findings.length === 0) {
    console.log(`✓ ${path}`);
    continue;
  }
  for (const f of findings) {
    if (allowed) {
      console.warn(`! ${path} (destructive-ok): ${f}`);
      warnings++;
    } else {
      console.error(`✗ ${path}: ${f}`);
      errors++;
    }
  }
}

if (changes.length === 0) console.log("Yeni migration yok.");
if (errors > 0) {
  console.error(
    `\n${errors} sorun. Yıkıcı değişiklik iki release'e bölünür (CLAUDE.md › Kural 4). ` +
      "Bilinçli bir silme adımıysa db-guardian onayından sonra migration'a " +
      "`-- shelfie: destructive-ok` satırını ekle.",
  );
  process.exit(1);
}
if (warnings > 0) console.log(`\n${warnings} uyarı (onaylı yıkıcı adım).`);
