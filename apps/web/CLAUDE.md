# apps/web — MyShelfie web

Next.js 15 (App Router, Turbopack), React 19, Tailwind 4, next-intl. Vercel'de; `main`'e
push = prod deploy.

## Yapı

- `app/[locale]/…` sayfalar (EN + TR); herkese açık sayfalar SEO için sunucuda render edilir
  (`lib/seo.ts`, `sitemap.ts`, `robots.ts`)
- `messages/en.json`, `messages/tr.json` — her yeni metin iki dosyaya da, aynı anahtarla
- Veri: **TanStack Query** (`lib/booksQueries.ts`, `lib/api.ts`). Redux yalnızca auth/UI
  (`lib/authSlice.ts`, `lib/uiSlice.ts`); sunucu verisini Redux'a koyma
- `lib/bookStatus.ts` durum kuralı (bitiş tarihi = okundu) — API ile aynı kalmalı
- `lib/importCsv.ts`, `lib/exportCsv.ts` ortak ayrıştırıcıyı `@shelfie/types`'tan kullanır
- `components/ui/` ortak bileşenler (button, glass, sheet, undo-toast…); aynı işi gören
  öğe her sayfada aynı görünsün, yeni stil yerine bunları genişlet

## Tasarım

Krem/bordo tema; logo paleti ve kararlar `docs/DECISIONS.md` › Tasarım ve
`marketing/BRAND.md`. Geri alınmış denemeleri (orman yeşili menü, tek büyük koyu cam panel,
gri fotoğraf) yeniden önerme. Animasyon minimal.

## Kontrol

```bash
pnpm --filter @shelfie/web typecheck
pnpm --filter @shelfie/web lint
pnpm --filter @shelfie/web build
```
