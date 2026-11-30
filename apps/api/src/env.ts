// apps/api/.env varsa yüklenir; üretimde değişkenler ortamdan gelir.
import "dotenv/config";

/**
 * Ortam değişkenleri tek yerden okunur. Hiçbiri zorunlu değil — API veritabanı
 * ve Firebase kimlik bilgileri olmadan da ayağa kalkar, eksik olan yalnızca o
 * bağımlılığa ihtiyaç duyan istekte hata döndürür.
 */
const isProduction = process.env.NODE_ENV === "production";

/**
 * Barındırma panellerine (Render, Vercel) JSON'dan kopyalanan değerler çoğu
 * zaman tırnaklarıyla birlikte yapıştırılıyor. .env dosyası tırnakları atar,
 * paneller atmaz; tırnaklı özel anahtar Firebase'de "Failed to parse private
 * key" hatası verir. Baştaki ve sondaki tek ya da çift tırnak temizlenir.
 */
function unquote(value: string | undefined): string {
  const trimmed = (value ?? "").trim();
  const match = /^(["'])([\s\S]*)\1$/.exec(trimmed);
  return match ? match[2] : trimmed;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  isProduction,
  port: Number(process.env.PORT ?? 4000),

  corsOrigins: (process.env.CORS_ORIGIN ?? "http://localhost:3000")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),

  databaseUrl: process.env.DATABASE_URL ?? "",

  /**
   * Kitap kataloğu (Open Library'den üretilen arama tablosu). Neon'da ayrı bir
   * projede durur; tanımlı değilse uygulama veritabanında aranır (yerel geliştirme).
   */
  catalogDatabaseUrl: process.env.CATALOG_DATABASE_URL || process.env.DATABASE_URL || "",

  firebase: {
    projectId: unquote(process.env.FIREBASE_PROJECT_ID),
    clientEmail: unquote(process.env.FIREBASE_CLIENT_EMAIL),
    // .env içinde tek satır olsun diye \n kaçışlı yazılır
    privateKey: unquote(process.env.FIREBASE_PRIVATE_KEY).replace(/\\n/g, "\n"),
  },

  /**
   * Yerel geliştirmede Firebase kimlik bilgisi olmadan çalışabilmek için.
   * Üretimde bilerek yok sayılır.
   */
  devUserId: isProduction ? "" : (process.env.DEV_USER_ID ?? ""),
} as const;

export const hasFirebaseCredentials = Boolean(
  env.firebase.projectId && env.firebase.clientEmail && env.firebase.privateKey,
);

export const hasDatabase = Boolean(env.databaseUrl);

export const hasCatalog = Boolean(env.catalogDatabaseUrl);
