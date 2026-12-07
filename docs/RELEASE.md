# Release

Staging yok; prod'da gerçek kullanıcı verisi var. Bu sayfa `/release` ve `/appstore`
komutlarının izlediği akıştır.

## Ortak ön kontrol (her release)

1. Çalışma alanı temiz; release'e girecek her şey commitli.
2. `release-verifier` subagent'ı: typecheck, lint, build, i18n anahtar eşitliği.
3. Şema değiştiyse (`apps/api/prisma/` diff'i son release'ten beri boş değilse):
   `db-guardian` subagent'ı → **GEÇER** olmadan devam yok.
4. `CHANGELOG.md` › Unreleased dolu ve kullanıcı diliyle yazılmış.

## API + veritabanı

Sıra önemli: **önce migration, sonra kod.** Migration'lar ekleyici (expand) olduğu için
eski kod yeni şemayla çalışmaya devam eder.

1. **Prova:** Neon konsolunda prod'dan `rehearsal-YYYYMMDD` branch'i aç. Onun adresiyle:
   ```bash
   DATABASE_URL_UNPOOLED='<rehearsal adresi>' pnpm --filter @shelfie/api db:deploy
   ```
   Hata yoksa API'yi yerelde bu adresle açıp `/health` ve birkaç ucu dene. Sonra branch'i sil.
2. **Yedek:** Neon'da prod'dan `pre-release-YYYYMMDD` branch'i aç (geri dönüş noktası).
3. **Prod migration — Zeynep kendi terminalinde:**
   ```bash
   pnpm --filter @shelfie/api db:deploy:neon
   ```
4. **Kod:** `git push origin main` → Render ve Vercel deploy eder.
5. **Duman testi:** `/health` → `database: ok`; web'de giriş, kitap listesi, kitap ekle/sil;
   iOS'ta uygulamayı aç, liste geliyor mu.
6. Birkaç gün sorun çıkmazsa yedek branch'i sil.

**Geri dönüş:** Kod → Render "Rollback" / Vercel "Instant Rollback". Veri → Neon'da prod'u
`pre-release-…` branch'inden geri yükle (o andan sonraki yazmalar kaybolur; son çare).

## Web (yalnızca web değiştiyse)

Ortak ön kontrol → push → Vercel preview'u kontrol et → duman testi. DB adımı yok.

## iOS

1. `apps/mobile/app.json › expo.version` artır (semver). Build numarası EAS'te otomatik.
2. Yeni izin/özel API varsa `ios.infoPlist` açıklamaları (EN) + `locales/` (TR).
3. Uygulamanın kullandığı API değişikliği önce prod'a çıkmış olmalı (API + veritabanı akışı).
4. `apps/mobile/store-assets/app-store/<sürüm>/metadata.md`: What's New (EN + TR), promosyon
   metni, gerekiyorsa anahtar kelime/alt başlık.
5. Build ve yükleme (Zeynep çalıştırır):
   ```bash
   cd apps/mobile
   eas build --platform ios --profile production
   eas submit --platform ios --latest
   ```
6. App Store Connect: metadata, ekran görüntüleri, sürüm notları, "Submit for Review".
7. App Review sırasında API uyanık olmalı (Better Stack açık mı?).
8. Onaylanınca: git tag `vX.Y.Z`, CHANGELOG'da sürüm başlığı, `/todo`, `/instagram`.

**OTA (`eas update --channel production`):** yalnızca aynı `runtimeVersion`'daki
kullanıcılara, incelemesiz gider. Yalnızca küçük JS düzeltmeleri; native/izin/config
değişikliği varsa yeni build.
