# apps/api — MyShelfie API

Express 5 + TypeScript (ESM), Prisma 7 (`@prisma/adapter-pg`), Postgres. Render free
plan'da çalışır. Ayrıntılı kurulum ve uç listesi: `apps/api/README.md`.

## Yapı

- `src/routes/` uçlar → `src/services/` iş mantığı → Prisma
- `src/schemas/` zod gövde doğrulaması; hatalı istek `400` + alan bazlı `details`
- `src/serializers.ts` DB satırlarını `@shelfie/types` şekline çevirir (tarihler `YYYY-MM-DD`)
- `src/middleware/auth.ts` Firebase ID token'ını doğrular, `req.user` doldurur
- `src/catalog/` Open Library kataloğu araması (ayrı veritabanı)
- `/ping` veritabanına gitmez (uyandırma için); `/health` DB'yi gerçekten yoklar

## İki veritabanı

| Değişken | Ne | Dikkat |
| --- | --- | --- |
| `DATABASE_URL` / `_UNPOOLED` | Uygulama verisi (users, books, quotes, goals) | Prisma migration'ları buraya |
| `CATALOG_DATABASE_URL` / `_UNPOOLED` | `catalog_books` (Open Library, ~750k kayıt) | Ayrı Neon projesi; `catalog:load` tabloyu yeniden yazar — sormadan çalıştırma |

Migration'lar `_UNPOOLED` (doğrudan) adresle çalışır (`prisma.config.ts`).

## Kurallar

- **Her sorgu `userId` ile daraltılır.** Yeni uçta `where: { userId: req.user.id, … }`
  olmadan okuma/yazma yok; başka kullanıcının kaydına erişim = veri sızıntısı.
- **Geriye dönük uyum:** eski iOS sürümleri canlı. Yanıttan alan silme/yeniden adlandırma
  yok; yeni gövde alanları opsiyonel; davranış değişikliği gerekiyorsa yeni alan/uç ekle.
  Tip değişikliği önce `packages/types`'ta yapılır.
- **Migration:**
  - Yeni migration yalnızca yerelde: `pnpm --filter @shelfie/api db:migrate` (`migrate dev`).
  - Mevcut tabloya yeni kolon: nullable ya da `DEFAULT`'lu.
  - Silme/yeniden adlandırma iki release'te (expand → contract); kod artık okumadıktan sonra sil.
  - Veri dönüştürmesi gerekiyorsa SQL'i migration'a yaz, idempotent olsun.
  - Oluşan `migration.sql`'i oku; Prisma'nın beklenmedik `DROP` üretmediğinden emin ol.
  - Bitince `db-guardian` subagent'ına incelet.
- **Prod'a uygulama:** Claude değil, Zeynep (`db:deploy:neon`) — `docs/RELEASE.md`.
- Eksik yapılandırma sunucuyu düşürmez, ilgili istek `503` döner; bu davranışı koru.
- `DEV_USER_ID` yalnızca yerelde; `NODE_ENV=production` iken yok sayılır.

## Kontrol

```bash
pnpm --filter @shelfie/api typecheck
pnpm --filter @shelfie/api build
```
