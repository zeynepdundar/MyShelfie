#!/usr/bin/env node
// MyShelfie prod koruması — Claude Code PreToolUse hook'u (Bash).
// Prod veritabanına dokunabilecek komutları engeller, geri alınması zor olanlar için
// onay ister. Kurallar CLAUDE.md › "Mutlak kurallar — prod verisi" ile aynıdır.
//
// Prod adreslerini kök .env.local'den kendisi okur; adresler hiçbir yere yazılmaz.

import { readFileSync } from "node:fs";
import { join } from "node:path";

const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();

function readStdin() {
  try {
    return JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return {};
  }
}

// .env dosyasındaki *_URL değerlerinden host ve Neon endpoint kimliğini çıkarır.
function hostsFrom(file, keyPattern) {
  let text = "";
  try {
    text = readFileSync(join(projectDir, file), "utf8");
  } catch {
    return [];
  }
  const out = new Set();
  for (const line of text.split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*["']?([^"'\s]+)/);
    if (!m || !keyPattern.test(m[1])) continue;
    try {
      const host = new URL(m[2]).hostname;
      if (!host || host === "localhost" || host === "127.0.0.1") continue;
      out.add(host);
      const endpoint = host.split(".")[0].replace(/-pooler$/, "");
      if (endpoint.startsWith("ep-")) out.add(endpoint);
    } catch {
      /* URL değil */
    }
  }
  return [...out];
}

function decide(decision, reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: decision,
        permissionDecisionReason: reason,
      },
    }),
  );
  process.exit(0);
}

const input = readStdin();
const cmd = String(input?.tool_input?.command ?? "");
if (!cmd) process.exit(0);

// 1) Kesin yasak: prod uygulama veritabanı
const prodHosts = hostsFrom(".env.local", /DATABASE_URL/);
const prodRules = [
  [/(^|[\s/"'=])\.env\.local\b/, "kök .env.local prod veritabanı adreslerini içeriyor"],
  [/db:(deploy|studio):neon/, "bu script prod Neon veritabanına bağlanır"],
  [/neonctl[^|;&]*\b(delete|reset|restore)\b/, "Neon'da silme/geri yükleme işlemi"],
];
for (const [re, why] of prodRules) {
  if (re.test(cmd)) {
    decide(
      "deny",
      `MyShelfie prod koruması: ${why}. Prod'a dokunan adımları Zeynep kendi terminalinde çalıştırır (docs/RELEASE.md).`,
    );
  }
}
for (const h of prodHosts) {
  if (cmd.includes(h)) {
    decide("deny", "MyShelfie prod koruması: komut prod veritabanı adresini içeriyor.");
  }
}

// 2) Her zaman yasak: veriyi şemaya zorla uyduran / silen Prisma komutları uzak DB'de
if (/prisma\s+(db\s+push|migrate\s+reset)|--force-reset|--accept-data-loss/.test(cmd) && /neon\.tech|DATABASE_URL\w*=/.test(cmd)) {
  decide("deny", "MyShelfie prod koruması: uzak veritabanında db push / migrate reset çalıştırılamaz.");
}

// 3) Onay iste: geri alınması zor ya da prod'a giden işlemler
const catalogHosts = hostsFrom("apps/api/.env", /CATALOG_DATABASE_URL/);
const askRules = [
  [/\b(db:reset|prisma\s+migrate\s+reset|prisma\s+db\s+push)\b/, "veritabanını sıfırlar/zorla günceller (yerel olduğundan emin ol)"],
  [/\bcatalog:load\b/, "katalog tablosunu yeniden yazar"],
  [/\bgit\s+push\b/, "main'e push prod'a deploy eder (Vercel + Render)"],
  [/\bgit\s+(reset\s+--hard|clean\s+-[a-z]*f|push\s+.*--force)/, "geri alınamaz git işlemi"],
  [/\beas\s+(update|submit)\b/, "canlı iOS kullanıcılarına ya da App Store'a gider"],
  [/\bvercel\b.*--prod\b/, "prod web deploy"],
  [/\bDATABASE_URL\w*=/, "komut bir veritabanı adresini elle veriyor (rehearsal branch mı, kontrol et)"],
];
for (const h of catalogHosts) {
  if (cmd.includes(h)) decide("ask", "MyShelfie: komut prod katalog veritabanı adresini içeriyor.");
}
for (const [re, why] of askRules) {
  if (re.test(cmd)) decide("ask", `MyShelfie: ${why}. Devam edilsin mi?`);
}

process.exit(0);
